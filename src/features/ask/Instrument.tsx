'use client';

import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react';
import { ask as words } from '@content/pages/ask';
import { Arrow } from '@/components/ui/Arrow';
import { Seal } from '@/components/ui/Seal';
import { Way } from '@/components/ui/Way';
import { quiet } from '@/features/chrome/still';
import { normPath } from '@/features/landscape/places';
import type { Step } from './brain';
import type { Place, Said, Words } from './mind';
import styles from './instrument.module.css';

/**
 * "Ask the painting": the instrument itself, wherever it stands. It is in the panel the header's door brings
 * (variant "sheet": Sheet.tsx), on every page. It can also stand as part of a page (variant "page": the question
 * line and a few questions to try at the left, what was found in the middle, how it was found at the right); no
 * page carries it so today. The same line,
 * the same three honest steps (mind.ts), the same words:
 *   0  a filed question: his line at once, sealed; no model;
 *   1  anything else: a search by word, shown as places (links), never as his answer, with the closer reading
 *      offered beside them at its price;
 *   2  the closer reading: the sentence-embedding model in the visitor's own browser; his line, sealed, or an honest
 *      no with the nearest places as links.
 * Beside what was found, how it was found: the real steps with their real numbers, each set down as it completes.
 * Where the painting is live it travels to the place that holds the answer (travel.ts).
 *
 * This file is what a page pays for the instrument before it is used: its markup and its state. Its works (mind.ts
 * and all under it, travel.ts) come with the first question, and stay for the session.
 */
export interface InstrumentHandle {
  /** the caret goes to its line */
  focus(): void;
  /** nothing more is set down (it is being closed): an answer on its way is dropped */
  stop(): void;
}

export interface InstrumentProps {
  ref?: Ref<InstrumentHandle>;
  /** what its ids begin with (two may stand in one document: Home's own and the header's sheet) */
  id: string;
  variant: 'page' | 'sheet';
  /** the question its line shows before anything is typed */
  placeholder: string;
  /** the questions to try: filed ones, so each is answered at once (questions.ts) */
  tries: readonly string[];
  /** the note beside it before anything is asked */
  hint: string;
  /** the question it opens with, asked as it mounts (the footer's example), or '' */
  ask?: string;
  /** what it shows before anything is asked: one of its questions and that question's answer, found at build
   *  exactly as the browser finds it */
  rest?: { q: string; answer: Said };
  /** take the focus as it mounts */
  autoFocus?: boolean;
  /** the sheet's way out, drawn beside its name */
  onClose?: () => void;
}

type View =
  | { kind: 'idle' }
  | { kind: 'said'; by: 'filed' | 'model'; answer: Said; n: number }
  | { kind: 'places'; q: string; w: Words; places: Place[] }
  | { kind: 'private' }
  | { kind: 'unknown'; score: number; floor: number; places: Place[] }
  | { kind: 'error'; places: Place[] }
  | { kind: 'failed' };

interface Mark {
  id: string;
  text: string;
}

// ---------------------------------------------------------------------- its works, fetched with the first question
interface Works {
  mind: typeof import('./mind');
  travel: typeof import('./travel');
}
let works: Promise<Works> | null = null;

function worksOf(): Promise<Works> {
  return (works ??= Promise.all([import('./mind'), import('./travel')]).then(
    ([mind, travel]) => ({ mind, travel }),
    (err: unknown) => {
      works = null; // (tried again with the next question)
      throw err;
    },
  ));
}

/**
 * The painting goes back to the page's own place, if an answer has sent it anywhere.
 * @param back  true: it travels home; false: a page change is taking it on from where it stands
 */
export function homeward(back: boolean) {
  void works?.then(
    (w) => (back ? w.travel.comeHome() : w.travel.forget()),
    () => {},
  );
}

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));
const mb = (bytes: number) => (bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0);
const kb = (bytes: number) => Math.max(1, Math.round(bytes / 1024));
/** A score as it is printed: cut to two places, never rounded up (to the floor, say). */
const two = (x: number) => (Math.floor(Math.max(0, x) * 100) / 100).toFixed(2);
/** A short time: the clock's own grain is a tenth of a millisecond. */
const ms = (x: number) => (x < 0.1 ? 'under 0.1' : x < 10 ? x.toFixed(1) : String(Math.round(x)));
/** A line this long is set a size smaller, so it stays a few lines. */
const LONG = 150;

/** A link as the corpus names it; on this very page, to the page itself when its anchor is not in the document. */
function hrefHere(href: string): string {
  if (typeof document === 'undefined') return href;
  const [path = '', id] = href.split('#');
  if (!id || normPath(path) !== normPath(location.pathname) || document.getElementById(id)) return href;
  return path;
}

/** A line of content with [links](/in/it). */
function Linked({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <a key={m.index} href={m[2]}>
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export function Instrument({
  ref,
  id,
  variant,
  placeholder,
  tries,
  hint,
  ask = '',
  rest,
  autoFocus,
  onClose,
}: InstrumentProps) {
  const t = words.trace;
  const r = words.result;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const out = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(variant === 'sheet' ? ask : '');
  /** the question whose answer is shown (a question to try wears the brush's mark while it is) */
  const [asked, setAsked] = useState(ask || rest?.q || '');
  const [view, setView] = useState<View>({ kind: 'idle' });
  const [trace, setTrace] = useState<Mark[]>([]);
  const [busy, setBusy] = useState(false); // (the closer reading is under way)
  const seq = useRef(0); // (the question being answered: an older one's steps are dropped)
  const answers = useRef(0);
  const hover = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** A step is set down (one that counts up, the model's arrival, in place; the painting's last journey, last). */
  const mark = (step: string, text: string) =>
    setTrace((prev) => {
      const i = prev.findIndex((m) => m.id === step);
      if (i < 0) return [...prev, { id: step, text }];
      if (step === 'travel') return [...prev.filter((m) => m.id !== step), { id: step, text }];
      return prev.map((m, j) => (j === i ? { id: step, text } : m));
    });
  const unmark = (step: string) => setTrace((prev) => prev.filter((m) => m.id !== step));

  // ------------------------------------------------------------------ the painting
  const travel = async (to: { stretch: number; u: number | null; place: string }, mine: number) => {
    const w = await worksOf();
    const went = await w.travel.travelTo(to);
    if (seq.current !== mine) return;
    if (went) mark('travel', fill(t.travel, { place: to.place }));
    else unmark('travel');
  };
  /** A place under the pointer or the focus: the painting goes there once it has rested on it a moment. */
  const visit = (p: Place) => {
    clearTimeout(hover.current);
    const mine = seq.current;
    hover.current = setTimeout(() => void travel(p, mine), 150);
  };

  // ------------------------------------------------------------------ the three steps
  /** Step 2: the model's reading (asked for, or at once when the model is already in the browser). */
  const read = async (q: string, w: Words, places: Place[], mine: number) => {
    const { mind } = await worksOf();
    if (seq.current !== mine) return;
    setBusy(true);
    if (mind.modelHere()) mark('load', fill(t.loaded, { total: mb(mind.modelHere()) }));
    const a = await mind.closer(q, w, (s: Step) => {
      if (seq.current !== mine) return;
      if (s.kind === 'load')
        mark(
          'load',
          s.done ? fill(t.loaded, { total: mb(s.total) }) : fill(t.loading, { got: mb(s.loaded), total: mb(s.total) }),
        );
      else if (s.kind === 'read') mark('read', fill(t.read, { n: s.tokens }));
      else if (s.kind === 'embed') mark('embed', fill(t.embed, { dim: s.dim, ms: ms(s.ms) }));
      else if (s.kind === 'guard') mark('guard', t.guard);
      else {
        mark('search', fill(t.search, { n: s.lines }));
        if (s.top[0]) mark('closest', fill(t.closest, { score: two(s.top[0].score), floor: two(s.floor) }));
      }
    });
    if (seq.current !== mine) return;
    setBusy(false);
    if (a.kind === 'answer') {
      setView({ kind: 'said', by: 'model', answer: a, n: ++answers.current });
      void travel(a, mine);
    } else if (a.kind === 'unknown') setView({ kind: 'unknown', score: a.score, floor: a.floor, places });
    else if (a.kind === 'private') setView({ kind: 'private' });
    else setView({ kind: 'error', places });
  };

  /** Steps 0 and 1 (and 2 at once, when the model is already here), for the question numbered `mine`. */
  const answerTo = async (q: string, mine: number) => {
    let mind: Works['mind'];
    let w: Words;
    try {
      ({ mind } = await worksOf());
      w = await mind.words();
    } catch {
      if (seq.current === mine) setView({ kind: 'failed' });
      return;
    }
    if (seq.current !== mine) return;
    mark('words', fill(t.words, { n: w.lines.length, kb: kb(w.bytes) }));
    const f = mind.first(q, w);
    if (f.kind === 'filed') {
      mark('filed', t.filed);
      setView({ kind: 'said', by: 'filed', answer: f.answer, n: ++answers.current });
      void travel(f.answer, mine);
    } else if (f.kind === 'private') {
      mark('guard', t.guard);
      setView({ kind: 'private' });
    } else {
      mark('lexical', fill(t.lexical, { n: f.passages, ms: ms(f.ms) }));
      mark(
        'count',
        f.places.length === 0 ? t.none : f.places.length === 1 ? t.one : fill(t.count, { n: f.places.length }),
      );
      if (mind.modelHere()) await read(q, w, f.places, mine);
      else setView({ kind: 'places', q, w, places: f.places });
    }
  };
  const run = (text: string) => {
    const q = text.trim();
    if (!q) return input.current?.focus();
    const mine = ++seq.current;
    clearTimeout(hover.current);
    homeward(true); // (another question: the painting returns to the page's own place)
    setAsked(q);
    setBusy(false);
    setTrace([]);
    void answerTo(q, mine);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(value);
  };
  /** A question to try: in the sheet it is written on the line as well; on the page its own row says it. */
  const pick = (q: string) => {
    setValue(variant === 'sheet' ? q : '');
    run(q);
  };
  /** The site's words are asked for as soon as the line is reached for: about 8 KB. */
  const warm = () =>
    void worksOf()
      .then((w) => w.mind.words())
      .catch(() => {});

  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus(),
    stop: () => {
      seq.current += 1;
      clearTimeout(hover.current);
    },
  }));

  // it opens on its line; or, opened by an example, with that question asked (the focus is left where the sheet
  // put it, so a phone's keyboard stays down over the answer)
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (ask) void answerTo(ask.trim(), ++seq.current);
    else if (autoFocus) {
      input.current?.focus({ preventScroll: true });
      warm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it opens
  }, []);
  useEffect(
    () => () => {
      seq.current += 1;
      clearTimeout(hover.current);
    },
    [],
  );

  // On the page the painting does not stay away for good: once the instrument has left the window it goes back to
  // the page's own place (it is the page's background from there on); and a page change takes it on from where it
  // stands. (In the sheet, the sheet sees to both as it closes.)
  useEffect(() => {
    const el = root.current;
    if (variant !== 'page' || !el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e && !e.isIntersecting) homeward(true);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      homeward(false);
    };
  }, [variant]);

  // what was found is brought into view when it comes outside the window, or outside the sheet's own scroll (a
  // phone, where it stands under the questions)
  useEffect(() => {
    if (view.kind === 'idle') return;
    out.current?.scrollIntoView({ block: 'nearest', behavior: quiet() ? 'instant' : 'smooth' });
  }, [view]);

  // ------------------------------------------------------------------ what is shown
  const placeRows = (places: Place[]) => (
    <ol className={styles.places} role="list">
      {places.map((p) => (
        <li key={p.id}>
          <a
            className={styles.place}
            href={hrefHere(p.href)}
            onPointerEnter={(e) => (e.pointerType === 'mouse' ? visit(p) : undefined)}
            onFocus={() => visit(p)}
          >
            <span className={`rec ${styles.where}`}>{p.source}</span>
            <span className={`small ${styles.snippet}`}>
              {p.snippet.map(([text, hit], i) => (hit ? <mark key={i}>{text}</mark> : text))}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
  /** His line, word for word, with the short lines that stand beside it on its page (a list's other items) in a
   *  lighter ink. When it has just been found the seal is pressed at its end: found, not written. */
  const answer = (v: { by: 'filed' | 'model'; answer: Said; n: number }) => (
    <figure className={styles.answer} data-long={v.answer.said.length > LONG ? '' : undefined}>
      <blockquote>
        {v.answer.before.map((line) => (
          <p key={line} className={`small ${styles.beside}`}>
            {line}
          </p>
        ))}
        <p className={styles.said}>
          {v.answer.said}
          {v.n ? (
            <span className={styles.seal} key={v.n}>
              <Seal />
            </span>
          ) : null}
        </p>
        {v.answer.after.map((line) => (
          <p key={line} className={`small ${styles.beside}`}>
            {line}
          </p>
        ))}
      </blockquote>
      <figcaption className={styles.from}>
        <p className="rec">
          {r.from} <a href={hrefHere(v.answer.href)}>{v.answer.source}</a>
        </p>
        <p className={styles.note}>{v.by === 'filed' ? r.filedNote : r.answerNote}</p>
      </figcaption>
    </figure>
  );
  // (what it rests on stays until the first answer has come: the middle is never empty)
  const resting = view.kind === 'idle' ? rest : null;

  return (
    <div
      ref={root}
      className={`row ${styles.ask}`}
      data-variant={variant}
      data-ask-here={variant === 'page' ? '' : undefined}
    >
      <h2 className={`label ${styles.name}`} id={`${id}-title`}>
        {words.label}
      </h2>
      {onClose ? (
        <button type="button" className={styles.close} onClick={onClose}>
          {words.close}
        </button>
      ) : null}

      <form className={styles.form} onSubmit={submit}>
        <div className={styles.line}>
          <input
            ref={input}
            className={styles.input}
            type="text"
            name="q"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={warm}
            placeholder={placeholder}
            maxLength={160}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-labelledby={`${id}-title`}
            aria-describedby={trace.length ? undefined : `${id}-hint`}
          />
          <button type="submit" className={`go ${styles.go}`}>
            <span className={styles.goWord}>{words.go}</span>
            <Arrow />
          </button>
        </div>
        <ul className={styles.tries} role="list" aria-label={words.tryLabel}>
          {variant === 'sheet' ? (
            <li className="label" aria-hidden="true">
              {words.tryLabel}
            </li>
          ) : null}
          {tries.map((q) => (
            <li key={q} className={variant === 'page' ? 'ledger__row' : undefined}>
              <button type="button" aria-current={asked === q ? 'true' : undefined} onClick={() => pick(q)}>
                {q}
              </button>
            </li>
          ))}
        </ul>
      </form>

      {/* what was found: his own line; or places; or an honest no */}
      <div ref={out} className={styles.out} aria-live="polite" data-live={view.kind === 'idle' ? undefined : ''}>
        {resting ? answer({ by: 'filed', answer: resting.answer, n: 0 }) : null}
        {view.kind === 'said' ? answer(view) : null}
        {view.kind === 'places' ? (
          <>
            {view.places.length ? (
              <>
                <h3 className="label">{r.places}</h3>
                {placeRows(view.places)}
              </>
            ) : (
              <p className={styles.no}>{r.none}</p>
            )}
          </>
        ) : null}
        {view.kind === 'private' ? <p className={styles.no}>{r.private}</p> : null}
        {view.kind === 'unknown' ? (
          <>
            <p className={styles.no}>{fill(r.unknown, { score: two(view.score), floor: two(view.floor) })}</p>
            <p className={`small soft ${styles.more}`}>
              <Linked text={r.unknownMore} />
            </p>
            {view.places.length ? (
              <div className={styles.nearest}>
                <h3 className="label">{r.nearest}</h3>
                <ul className="rec" role="list">
                  {view.places.map((p) => (
                    <li key={p.id}>
                      <a href={hrefHere(p.href)} onFocus={() => visit(p)}>
                        {p.source}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : null}
        {view.kind === 'error' ? (
          <>
            {view.places.length ? (
              <>
                <h3 className="label">{r.places}</h3>
                {placeRows(view.places)}
              </>
            ) : (
              <p className={styles.no}>{r.none}</p>
            )}
            <p className={`small soft ${styles.more}`}>{r.error}</p>
          </>
        ) : null}
        {view.kind === 'failed' ? <p className={styles.no}>{r.failed}</p> : null}
      </div>

      {/* beside it. The next step, offered at its price: never taken for the visitor (once the model is here it
          costs nothing more, and a typed question is read by it at once). Then, before anything is asked, what this
          is; after, how the answer was found, step by step. */}
      <aside className={styles.margin}>
        {view.kind === 'places' ? (
          <div className={styles.offer}>
            <p className={styles.hint}>{r.closerCost}</p>
            <button
              type="button"
              className={`go ${styles.closer}`}
              disabled={busy}
              onClick={() => void read(view.q, view.w, view.places, seq.current)}
            >
              <Way>{r.closer}</Way>
            </button>
          </div>
        ) : null}
        {trace.length ? (
          <>
            <h3 className="label">{t.title}</h3>
            <ol className={`rec ${styles.trace}`} role="list">
              {trace.map((m) => (
                <li key={m.id}>{m.text}</li>
              ))}
            </ol>
          </>
        ) : (
          <p className={styles.hint} id={`${id}-hint`}>
            {hint}
          </p>
        )}
      </aside>
    </div>
  );
}
