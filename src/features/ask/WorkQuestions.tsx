'use client';

import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { ask, followUps } from '@content/pages/ask';
import { work } from '@content/pages/work';
import { Arrow } from '@/components/ui/Arrow';
import { readEssay } from '@/features/work/EssayReader';
import type { Place, Said } from './mind';
import styles from './questions.module.css';

type Result =
  | { kind: 'message'; message: string }
  | { kind: 'essay'; id: string; title: string; date: string; section?: string; heading?: string }
  | { kind: 'quote'; answers: Said[]; semantic: boolean }
  | { kind: 'matches'; places: Place[]; note?: string; limit?: string };

type Reading = { query: string; response: Result; next: string[] };

// Only a submitted question needs the search code and corpus. Share both across
// rapid follow-ups, and retry either failure on the next question.
async function prepareSearch() {
  const [mind, response] = await Promise.all([import('./mind'), fetch('/ask/words.json')]);
  return { mind, words: await mind.readWords(response) };
}

let ready: ReturnType<typeof prepareSearch> | null = null;
function localSearch() {
  return (ready ??= prepareSearch().catch((error: unknown) => {
    ready = null;
    throw error;
  }));
}

const keyOf = (s: string) =>
  s
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.?!…]+$/, '');

// Only published titles and headings rendered here. An ambiguous subject, an
// extra condition or an unrelated question falls through to the normal search.
const topic = (s: string) =>
  s
    .replace(/^what (?:is|are) /, '')
    .replace(/^(?:an? |the )/, '')
    .replace(/^(?:ai )?(agent|assistant)s?$/, '$1');
function comparison(s: string) {
  const m = s.match(
    /^(?:(?:what(?:'s|’s| is) )?(?:the )?difference between (.+) and (.+)|(.+) (?:vs\.?|versus) (.+))$/,
  );
  if (m) return [topic(m[1] ?? m[3]!), topic(m[2] ?? m[4]!)].sort().join('|');
}

function essayFor(main: HTMLElement | null | undefined, query: string) {
  const details = main?.querySelectorAll<HTMLDetailsElement>('[aria-labelledby="essays-title"] details[id^="essay-"]');
  const key = keyOf(query);
  const pair = comparison(key);
  const read = key.match(
    /^(?:(?:do you have |have you written |show me |where can i |can i )?(?:(?:an? |any |your )?(?:articles?|essays?|writing|posts?)|read|what have you written) (?:on |about )?)(.+?)(?: here)?$/,
  );
  const matches = [];
  for (const article of details ?? []) {
    const title = article.querySelector('summary > span')?.textContent;
    if (!title) continue;
    const date = article.querySelector('summary > time')?.textContent ?? '';
    const entry = { id: article.id, title, date };
    if (keyOf(title) === key) return entry;
    if (read && topic(read[1]!) === topic(keyOf(title))) matches.push(entry);
    for (const node of article.querySelectorAll<HTMLElement>('[data-prose] > h2[id]')) {
      const heading = node.textContent?.trim();
      if (heading && (key === keyOf(heading) || (pair && pair === comparison(keyOf(heading)))))
        matches.push({ ...entry, heading, section: node.id });
    }
  }
  return matches.length === 1 ? matches[0] : undefined;
}

function useful(reading: Reading | null) {
  const answer = reading?.response;
  return !!answer && answer.kind !== 'message' && (answer.kind !== 'matches' || answer.places.length > 0);
}

type Drawing = { href: string; caption: string; view: ReactNode };

// A caption can talk about stars or tick marks far above the reader. Put
// the original drawing next to its own words, never beside a merely similar
// result. Neither the question nor the selection belongs in route history.
function drawingFor(answer: Result | undefined, drawings: Drawing[] | undefined) {
  const rows = answer?.kind === 'quote' ? answer.answers : answer?.kind === 'matches' ? answer.places : [];
  const [only] = rows;
  if (rows.length !== 1 || !only) return;
  const text = 'said' in only ? only.said : only.snippet.map(([part]) => part).join('');
  return drawings?.find(({ href, caption }) => href === only.href && text.includes(caption))?.view;
}

/** Search is local. There is deliberately no name on the input or action on the form. */
export function WorkQuestions({ snapshot, drawings }: { snapshot: string; drawings?: Drawing[] }) {
  function citation({ href, source }: Pick<Place, 'href' | 'source'>) {
    return href.split('#')[0] === '/work/' ? `${source} · ${snapshot}` : source;
  }
  const field = useRef<HTMLTextAreaElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const paths = useRef<HTMLDivElement>(null);
  const origin = useRef<{ control: HTMLElement; y: number } | null>(null);
  const attempt = useRef(0);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [percent, setPercent] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [reading, setReading] = useState<Reading | null>(null);
  const [previous, setPrevious] = useState<Reading | null>(null);
  const response = reading?.response;
  const hasAnswer = useful(reading);
  const last = previous && keyOf(previous.query) !== keyOf(text) ? previous : null;
  const suggestions = (reading?.next ?? ask.examples)
    .filter((q) => !last || keyOf(q) !== keyOf(last.query))
    .slice(0, hasAnswer ? 2 : 3);

  // A reader can scroll away while the same input or download button still has focus.
  function activeTrigger() {
    const start = origin.current;
    if (!start || document.activeElement !== start.control || Math.abs(scrollY - start.y) > 1) return null;
    return start.control;
  }

  function follow(control: HTMLElement | null) {
    control?.focus({ preventScroll: true });
    origin.current = control && { control, y: scrollY };
  }

  useLayoutEffect(() => {
    const trigger = activeTrigger();
    if (!response || !result.current || !trigger) return;
    const box = result.current.getBoundingClientRect();
    const plot = result.current.parentElement?.querySelector('figure');
    const throughDrawing = Math.max(box.bottom, plot?.getBoundingClientRect().bottom ?? 0);
    const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    const viewport = window.visualViewport;
    const top = Math.max(header, viewport?.offsetTop ?? 0) + 12;
    const bottom = (viewport ? viewport.offsetTop + viewport.height : innerHeight) - 20;
    if (trigger === result.current || trigger.closest('[data-meaning]')) {
      // The previous control has been replaced. Keep the question with the
      // first line of the passage, including on a short screen.
      const start = field.current?.getBoundingClientRect().top ?? box.top;
      const end = Math.max(throughDrawing, paths.current?.getBoundingClientRect().bottom ?? 0);
      const distance = Math.min(start - top, Math.max(0, end - bottom));
      if (Math.abs(distance) > 1) scrollBy({ top: distance, behavior: 'instant' });
      return;
    }
    const control = trigger.getBoundingClientRect();
    if (control.bottom < top || control.top > bottom) return;
    const room = control.top - top;
    const distance = Math.min(room, throughDrawing - bottom);
    if (distance > 1) scrollBy({ top: distance, behavior: 'instant' });
  }, [response]);

  function change(value: string) {
    attempt.current++;
    origin.current = null;
    setText(value);
    setStatus('');
    if (!value.trim()) setPrevious(null);
    else if (hasAnswer) setPrevious(reading);
    setReading(null);
  }

  function revisit(saved: Reading) {
    attempt.current++;
    follow(result.current);
    setStatus('');
    setPrevious(hasAnswer ? reading : null);
    setText(saved.query);
    setReading(saved);
  }

  async function submit(value: string, control: HTMLElement | null, semantic = false) {
    const query = value.trim();
    if (!query) {
      field.current?.focus();
      return;
    }
    if (!semantic && value !== text) change(value);
    // A retry of the same text must not announce the last error along
    // with the new loading state. Keep any previous successful result.
    else if (!semantic && response?.kind === 'message') setReading(null);
    follow(control);
    const run = ++attempt.current;
    const show = (response: Result, next = ask.examples) => setReading({ query, response, next });
    const essay = essayFor(field.current?.closest('main'), query);
    if (essay) {
      setStatus('');
      show({ kind: 'essay', ...essay }, ask.examples.slice(1));
      return;
    }
    setPercent(0);
    setStatus(semantic ? (loaded ? ask.matching : ask.loading) : ask.fetching);
    try {
      const { mind, words } = await localSearch();
      if (run !== attempt.current) return;
      setLoaded(mind.modelHere() > 0);
      const found = mind.first(query, words);
      // Offer only existing filed questions with another passage to read.
      // This also catches aliases such as a project name typed on its own.
      function related(shown: (Said | Place)[]) {
        const href = shown[0]?.href;
        const choices = followUps[href?.split('#')[1] ?? ''] ?? [];
        const prior = (hasAnswer ? reading : previous)?.response;
        // A previous overview can still be worth exploring one excerpt at a time.
        // A fully visible keyword match also counts, even with highlighted runs.
        const previousResults = prior?.kind === 'quote' ? prior.answers : prior?.kind === 'matches' ? prior.places : [];
        const readable = previousResults.length === 1 ? [...shown, ...previousResults] : shown;
        const seen = readable.map((a) => keyOf('said' in a ? a.said : a.snippet.map(([part]) => part).join('')));
        return [...new Set([...choices, ...ask.examples])].filter((q) => {
          const candidate = mind.first(q, words);
          return (
            candidate.kind === 'filed' &&
            candidate.answers.some((a) => !seen.some((excerpt) => excerpt.includes(keyOf(a.said))))
          );
        });
      }
      if (found.kind === 'private') show({ kind: 'message', message: ask.private });
      else if (found.kind === 'filed')
        show({ kind: 'quote', answers: found.answers, semantic: false }, related(found.answers));
      else if (!semantic) {
        // A different ranking of this edition cannot supply missing names.
        // Keep the full quotation and avoid offering a download in this case.
        const [only] = found.places;
        const asksWhich =
          found.places.length === 1 &&
          only?.href.endsWith('#row-briefbench') &&
          /\b(which|what|name|list|examples?)\b/i.test(query) &&
          /\btips?\b/i.test(query) &&
          /\b(three|3|worked|effective|gains?|helped)\b/i.test(query) &&
          only.snippet
            .map(([part]) => part)
            .join('')
            .includes('Of 59 tips, 12 had results on these tasks. Three helped');
        show(
          { kind: 'matches', places: found.places, limit: asksWhich ? ask.unnamedTips : undefined },
          related(found.places),
        );
      } else {
        const answer = await mind.closer(query, words, (step) => {
          if (run !== attempt.current || step.kind !== 'load') return;
          if (step.done) setStatus(ask.matching);
          else if (step.total) setPercent(Math.floor((100 * step.loaded) / step.total));
        });
        if (run !== attempt.current) return;
        setLoaded(mind.modelHere() > 0);
        if (answer.kind === 'answer') {
          if (activeTrigger()) follow(result.current);
          show({ kind: 'quote', answers: [answer], semantic: true }, related([answer]));
        } else if (answer.kind === 'private') show({ kind: 'message', message: ask.private });
        else
          show(
            {
              kind: 'matches',
              places: found.places,
              note: answer.kind === 'error' ? ask.failed : ask.unsure,
            },
            related(found.places),
          );
      }
    } catch {
      if (run === attempt.current) show({ kind: 'message', message: ask.unavailable });
    } finally {
      if (run === attempt.current) setStatus('');
    }
  }

  function clear() {
    change('');
    field.current?.focus();
  }

  return (
    <section
      data-js-only
      data-reading={hasAnswer || undefined}
      className={styles.questions}
      aria-labelledby="questions-title"
      onKeyDown={(event) => {
        if (event.target instanceof Element && event.target.closest('figure')) return;
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          clear();
        }
      }}
    >
      <h2 className="section-name" id="questions-title" tabIndex={-1}>
        {ask.title}
      </h2>
      <div className={styles.body}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            // Keep hardware Enter in the field. If the on-screen keyboard covers the page,
            // hand focus to the submit button while the user is still activating the form.
            const view = window.visualViewport;
            const covered = view && view.scale === 1 && view.height + 1 < document.documentElement.clientHeight;
            const editing = document.activeElement === field.current && !covered;
            void submit(text, editing ? field.current : (event.nativeEvent.submitter ?? result.current));
          }}
        >
          <div className={styles.field}>
            <textarea
              rows={1}
              aria-label={ask.label}
              aria-describedby="question-hint"
              ref={field}
              value={text}
              placeholder={ask.placeholder}
              autoComplete="off"
              spellCheck={false}
              maxLength={220}
              enterKeyHint="search"
              onChange={(event) => change(event.currentTarget.value.replace(/[\r\n]+/g, ' '))}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }}
            />
            <span aria-hidden="true">{text} </span>
          </div>
          {text && (
            <button type="button" className={styles.clear} onClick={clear}>
              {ask.clear}
            </button>
          )}
          <button type="submit" className={styles.submit}>
            {ask.submit} <Arrow />
          </button>
        </form>
        <p id="question-hint" className={response ? 'visually-hidden' : styles.hint}>
          {ask.hint}
        </p>
        <div role="status" tabIndex={-1} aria-atomic="true" ref={result} className={styles.result}>
          {response?.kind === 'message' && <p>{response.message}</p>}
          {response?.kind === 'essay' && (
            <>
              <button
                type="button"
                aria-controls={response.id}
                onClick={(event) => readEssay(response.id, response.section, event.currentTarget)}
              >
                {(response.heading ? ask.section : ask.read).replace('{title}', response.heading ?? response.title)}{' '}
                <Arrow />
              </button>
              <small>
                {[response.heading ? response.title : work.writing, response.date].filter(Boolean).join(' · ')}
              </small>
            </>
          )}
          {response?.kind === 'quote' && (
            <>
              {response.semantic && <small>{ask.nearest}</small>}
              {response.answers.map((answer, i) => (
                <div key={answer.said}>
                  <blockquote>{answer.said}</blockquote>
                  {answer.source !== response.answers[i + 1]?.source && <small>{citation(answer)}</small>}
                </div>
              ))}
            </>
          )}
          {response?.kind === 'matches' && (
            <>
              {response.places.length === 0 ? (
                <p>{ask.missing}</p>
              ) : (
                <>
                  <small>{response.limit ?? ask.matches}</small>
                  {response.places.map((place) => (
                    <div key={place.id}>
                      <p>{place.snippet.map(([part, hit], i) => (hit ? <mark key={i}>{part}</mark> : part))}</p>
                      <small>{citation(place)}</small>
                    </div>
                  ))}
                </>
              )}
              {response.note && <small>{response.note}</small>}
            </>
          )}
          {status && response?.kind !== 'matches' && <small>{status}</small>}
        </div>
        {drawingFor(response, drawings)}
      </div>
      <div className={styles.paths} ref={paths}>
        {last && (
          <button type="button" className={styles.previous} onClick={() => revisit(last)}>
            <span>{ask.previous}</span> <span>{last.query}</span>
          </button>
        )}
        {hasAnswer && <span id="questions-next">{ask.next}</span>}
        <div className={styles.examples} role="group" aria-labelledby={hasAnswer ? 'questions-next' : undefined}>
          {suggestions.map((q) => (
            <button type="button" key={q} onClick={() => void submit(q, result.current)}>
              {q}
            </button>
          ))}
        </div>
        {response?.kind === 'matches' && !response.limit && (
          <div className={styles.extra}>
            <button
              type="button"
              data-meaning
              className={styles.meaning}
              aria-disabled={!!status}
              onClick={(event) => {
                if (!status) void submit(text, event.currentTarget, true);
              }}
            >
              {ask.optional}
              {!loaded && <small> · {ask.size}</small>}
            </button>
            <small aria-live="polite">
              {status}
              {status === ask.loading && percent > 0 && <span aria-hidden="true"> {percent}%</span>}
            </small>
          </div>
        )}
      </div>
    </section>
  );
}
