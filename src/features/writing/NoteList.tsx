'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { writing } from '@content/pages/writing';
import { FIND_FROM, found as findIn } from './filter-list';
import {
  ORDER,
  PAGE_SIZE,
  PROPERTIES,
  SORTS,
  asksOf,
  passes,
  readAddress,
  termsOf,
  writeAddress,
  type Entry,
  type Facet,
  type Picked,
  type Sort,
} from './properties';
import { SortMenu } from './SortMenu';
import styles from './writing.module.css';

/** The address's query (?topic=agents,evaluation&sort=oldest), read in the browser only. */
const address = () => location.search;
const never = () => () => {};

/** "Nov 26, 2026": the list's dates, short. */
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${SHORT[m! - 1]} ${d}, ${y}`;
};
const valuesOf = new Map(PROPERTIES.map((p) => [p.id, p.of]));
/** The build's index of notes, asked for once a page load, by its address (a failed request is asked again). */
const requests = new Map<string, Promise<Entry[]>>();
function indexAt(url: string): Promise<Entry[]> {
  let p = requests.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.json() as Promise<{ notes: Entry[] }>;
      })
      .then((d) => d.notes);
    requests.set(url, p);
    p.catch(() => requests.delete(url));
  }
  return p;
}
/** The phone's sheet (a dialog: over the page, which never moves). */
const SHEET = 'note-filter';
const sheetOf = () => document.getElementById(SHEET) as HTMLDialogElement | null;

/** One note's row: its title and line, then its type, topic, project, reading time and date. */
function Row({ e }: { e: Entry }) {
  return (
    <li className={styles.note} data-note={e.slug} data-topic={e.topic} data-kind={e.kind}>
      <span className={styles.noteText}>
        <Link href={`/writing/${e.slug}/`} prefetch={false} className={styles.noteTitle}>
          {e.title}
        </Link>
        <span className={styles.noteLine}>{e.line}</span>
      </span>
      <span className={styles.props}>
        <span className={styles.prop}>{e.kind ? writing.kinds[e.kind] : null}</span>
        <span className={styles.prop}>{e.topic ? writing.topics[e.topic] : null}</span>
        <span className={`${styles.prop} ${styles.project}`}>{e.project ?? null}</span>
        <span className={`${styles.prop} ${styles.read}`}>{writing.min.replace('{n}', String(e.minutes))}</span>
        <time className={`${styles.prop} ${styles.date}`} dateTime={e.date}>
          {shortDate(e.date)}
        </time>
      </span>
    </li>
  );
}

/**
 * Writing's list and its filter. The page is drawn with its own few notes (`first`, a page of the list: the newest,
 * or a numbered page's), so it weighs the same however many notes there are. Every note is in the build's index
 * (/writing/notes.json, by the tag the page was built with: `index`), which is asked for once, only when the reader
 * turns to the filter, the order or "Show more", or when the address asks for a choice; from then on the choosing,
 * the counting, the order and "Show more" are all in the browser, and instant. Within a property any chosen value
 * will do; between properties every one must; each choice says how many notes it would show given the others. What
 * is chosen is kept in the address's query (never its path: a new path is a new page here, and the painting would
 * travel), so it can be shared; a shared address is chosen before the page's first paint (WritingIndex's script
 * hides the list until it is). The filter never makes the page longer: beside the list a short column of ruled
 * rows, a property a row saying what is chosen in it ("Topic · All"), each opening its choices on a sheet that floats
 * over the list (one at a time; a press elsewhere or Escape closes it); a long property's sheet scrolls and has a
 * search of its own (./filter-list). On a phone one button opens the same filter on a sheet from the foot of the
 * window. Without a script the page's notes are listed whole and the numbered pages lead on (`children`).
 */
export function NoteList({
  first,
  offset = 0,
  total,
  facets,
  index,
  children,
}: {
  first: Entry[];
  /** where `first` begins in the whole list, newest first (a numbered page's) */
  offset?: number;
  total: number;
  facets: Facet[];
  index: string;
  children?: ReactNode;
}) {
  const query = useSyncExternalStore(never, address, () => '');
  const [all, setAll] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<Picked | undefined>(undefined);
  const [sort, setSort] = useState<Sort | undefined>(undefined);
  const [words, setWords] = useState('');
  const [limit, setLimit] = useState<number | undefined>(undefined);
  // (the property whose choices are open, one at a time; each long property's own search; the phone's sheet)
  const [pop, setPop] = useState<string | null>(null);
  const [finds, setFinds] = useState<Record<string, string>>({});
  const [inSheet, setInSheet] = useState(false);

  // (a property's choices close at a press anywhere else, or Escape, and the row takes the focus back)
  useEffect(() => {
    if (!pop) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.(`[data-prop="${pop}"]`)) setPop(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || sheetOf()?.open) return;
      document.querySelector<HTMLButtonElement>(`[data-prop="${pop}"] > button`)?.focus();
      setPop(null);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [pop]);

  // the index, asked for once (the request is kept: a page come back to has it at once)
  const load = useCallback(() => {
    if (all) return;
    indexAt(index).then(setAll, () => setFailed(true));
  }, [index, all]);

  // (an address that asks for a choice asks for the index at once; once this list has read the address, the page's
  // own hiding of it before the first paint is over: it hides itself from here while the index is on its way)
  useEffect(() => {
    if (query !== location.search) return;
    if (asksOf(query)) load();
    document.documentElement.classList.remove('notes-pending');
  }, [query, load]);

  // (what the reader chose, else what the address names, else nothing: the list as it stands, newest first)
  const named = readAddress(query, facets);
  const now = picked ?? named.picked;
  const order = sort ?? named.sort;
  const terms = termsOf(words);
  const chosen = Object.values(now).reduce((n, v) => n + v.length, 0);
  const active = chosen > 0 || terms.length > 0 || order !== 'newest';
  const pending = active && !all && !failed;

  // the notes that pass, in order: from the index once it is here, else (before it, or if it never comes) the page's own
  const matches = (all ?? first).filter((e) => passes(e, now, terms)).sort(ORDER[order]);
  const from = all && !active ? offset : 0;
  const shown = all ? matches.slice(from, from + (limit ?? (active ? PAGE_SIZE : first.length))) : matches;
  const left = (all ? matches.length : active ? 0 : total - offset) - from - shown.length;
  const found = all ? matches.length : failed && active ? matches.length : null;

  const keep = (next: Picked, nextSort: Sort) => {
    history.replaceState(
      history.state,
      '',
      `${location.pathname}${writeAddress(location.search, next, nextSort)}${location.hash}`,
    );
  };
  const toggle = (facet: string, option: string) => {
    load();
    const was = now[facet] ?? [];
    const next = { ...now, [facet]: was.includes(option) ? was.filter((v) => v !== option) : [...was, option] };
    setPicked(next);
    setLimit(undefined);
    keep(next, order);
  };
  const clear = () => {
    setPicked({});
    setWords('');
    setLimit(undefined);
    keep({}, order);
  };
  const reorder = (s: Sort) => {
    load();
    setSort(s);
    setLimit(undefined);
    keep(now, s);
  };
  const more = () => {
    load();
    setLimit(shown.length + PAGE_SIZE);
  };
  const count = (facet: string, option: string, inAll: number) => {
    if (!all) return inAll;
    const of = valuesOf.get(facet)!;
    return all.filter((e) => of(e).includes(option) && passes(e, now, terms, facet)).length;
  };
  const say = (s: string, n: number) => s.replace('{n}', String(n)).replace('{total}', String(total));
  const status = pending
    ? writing.list.finding
    : found === null || found === total
      ? say(writing.list.every, total)
      : say(writing.list.shown, found);
  const c = writing.list.columns;

  /** What a property's row says is chosen: "All", one name, or the first and how many more. */
  const summary = (f: Facet) => {
    const names = f.options.filter((o) => (now[f.id] ?? []).includes(o.id)).map((o) => o.label);
    if (!names.length) return writing.filter.any;
    return names.length === 1 ? names[0] : `${names[0]} +${names.length - 1}`;
  };

  /** The filter: its name and "Clear all", the search, then a ruled row a property, which opens its choices (in the
   *  side column a sheet floating over the list; in the phone's sheet, under the row). */
  const body = (where: 'side' | 'sheet') => (
    <>
      <div className={styles.sideHead}>
        <p>{writing.filter.title}</p>
        {chosen || words ? (
          <button type="button" className={styles.clear} onClick={clear}>
            {writing.filter.clear}
          </button>
        ) : null}
        {where === 'sheet' ? (
          <button type="button" className={styles.done} onClick={() => sheetOf()?.close()}>
            {writing.filter.done}
          </button>
        ) : null}
      </div>
      <label className={styles.search}>
        <span className="visually-hidden">{writing.filter.search}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="M12.6 12.6 17 17" />
        </svg>
        <input
          type="search"
          placeholder={writing.filter.search}
          value={words}
          onChange={(e) => {
            load();
            setWords(e.target.value);
            setLimit(undefined);
          }}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <ul className={styles.facets} role="list">
        {facets.map((f) => {
          const on = now[f.id] ?? [];
          const isOpen = pop === f.id;
          const id = `${where}-choices-${f.id}`;
          const options = findIn(f.options, on, finds[f.id]);
          return (
            <li key={f.id} className={styles.facet} data-prop={f.id} data-open={isOpen ? '' : undefined}>
              <button
                type="button"
                className={styles.facetRow}
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => {
                  load();
                  setPop(isOpen ? null : f.id);
                }}
              >
                <span className={styles.facetName}>{f.label}</span>
                <span className={styles.facetValue} data-any={on.length ? undefined : ''}>
                  {summary(f)}
                </span>
                <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                  <path d="M3 4.5 6 7.5 9 4.5" />
                </svg>
              </button>
              {isOpen ? (
                <div className={styles.choices} id={id} role="group" aria-label={f.label}>
                  {f.options.length > FIND_FROM ? (
                    <label className={styles.find}>
                      <span className="visually-hidden">
                        {f.label}: {writing.filter.find}
                      </span>
                      <input
                        type="search"
                        placeholder={writing.filter.find}
                        value={finds[f.id] ?? ''}
                        onChange={(e) => setFinds((v) => ({ ...v, [f.id]: e.target.value }))}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                  ) : null}
                  <ul role="list">
                    {options.map((o) => {
                      const n = count(f.id, o.id, o.total);
                      const checked = on.includes(o.id);
                      return (
                        <li key={o.id}>
                          <label className={styles.option} data-empty={!n && !checked ? '' : undefined}>
                            <input type="checkbox" checked={checked} onChange={() => toggle(f.id, o.id)} />
                            <span className={styles.box} aria-hidden="true">
                              <svg viewBox="0 0 12 12" focusable="false">
                                <path d="M2.5 6.4 5 8.8 9.6 3.4" />
                              </svg>
                            </span>
                            <span className={styles.optionLabel}>{o.label}</span>
                            <span className={styles.optionCount}>
                              <span className="visually-hidden">, </span>
                              {n}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );

  return (
    <>
      <div className={styles.tools} data-js-only="" onPointerEnter={load} onFocus={load}>
        <p className={styles.count} role="status">
          {status}
        </p>
        <button
          type="button"
          className={styles.toggle}
          aria-haspopup="dialog"
          onClick={() => {
            load();
            setInSheet(true);
            sheetOf()?.showModal();
          }}
        >
          <Funnel />
          {writing.filter.open}
          {chosen ? <span className={styles.badge}>{chosen}</span> : null}
        </button>
        <SortMenu
          label={writing.list.sort.label}
          value={order}
          options={SORTS.map((id) => ({ id, label: writing.list.sort[id] }))}
          onChange={reorder}
        />
      </div>

      <aside
        className={styles.side}
        aria-label={writing.filter.title}
        data-js-only=""
        onPointerEnter={load}
        onFocus={load}
      >
        {body('side')}
      </aside>
      <dialog
        id={SHEET}
        className={styles.sheet}
        aria-label={writing.filter.title}
        onClose={() => {
          setInSheet(false);
          setPop(null);
        }}
        onClick={(e) => {
          // (a press on the dim around the sheet closes it)
          if (e.target === e.currentTarget) sheetOf()?.close();
        }}
      >
        {inSheet ? body('sheet') : null}
      </dialog>

      <div className={styles.list}>
        <div className={styles.head} aria-hidden="true">
          <span>{c.title}</span>
          <span>{c.kind}</span>
          <span>{c.topic}</span>
          <span>{c.project}</span>
          <span>{c.read}</span>
          <span>{c.date}</span>
        </div>
        <ol
          className={styles.notes}
          role="list"
          data-notes=""
          data-pending={pending ? '' : undefined}
          aria-busy={pending || undefined}
        >
          {shown.map((e) => (
            <Row key={e.slug} e={e} />
          ))}
        </ol>
        <p className={styles.none} data-none="" hidden={pending || !active || matches.length > 0}>
          {writing.list.none}
        </p>
        {left > 0 && !pending ? (
          <button type="button" className={styles.showMore} data-js-only="" onClick={more}>
            {limit !== undefined && !all
              ? writing.list.finding
              : writing.list.more.replace('{n}', String(Math.min(PAGE_SIZE, left)))}
          </button>
        ) : null}
        {children}
      </div>
    </>
  );
}

/** The phone's "Filters" button: three lines narrowing, drawn. */
const Funnel = () => (
  <svg className={styles.funnel} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M3 5.5h14M5.5 10h9M8 14.5h4" />
  </svg>
);
