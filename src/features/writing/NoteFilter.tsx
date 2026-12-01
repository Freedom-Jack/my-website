'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { writing } from '@content/pages/writing';
import { FIND_FROM, folds, shortList } from './filter-list';
import { SortMenu } from './SortMenu';
import styles from './writing.module.css';

/** A property to choose the notes by, and its choices (only those some note has). */
export interface Facet {
  id: string;
  label: string;
  options: { id: string; label: string }[];
}
/** A note in the list, as the filter reads it: its properties' values, its words to search, what it sorts by. */
export interface Row {
  key: string;
  date: string;
  minutes: number;
  /** its place in the series (the order it was published in) */
  order: number;
  values: Record<string, string[]>;
  search: string;
}
type Picked = Record<string, string[]>;
const SORTS = ['newest', 'oldest', 'shortest', 'longest'] as const;
type Sort = (typeof SORTS)[number];

/** The address's query (?topic=agents,evaluation&kind=fix&sort=oldest), read in the browser only. */
const address = () => location.search;
const never = () => () => {};

/** Does a note pass every chosen property (but `except`), and the search? Within a property any choice will do. */
function passes(row: Row, picked: Picked, words: string[], except?: string) {
  for (const [id, chosen] of Object.entries(picked)) {
    if (id === except || !chosen.length) continue;
    if (!chosen.some((c) => row.values[id]?.includes(c))) return false;
  }
  return words.every((w) => row.search.includes(w));
}

const ORDER: Record<Sort, (a: Row, b: Row) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.order - a.order,
  oldest: (a, b) => a.date.localeCompare(b.date) || a.order - b.order,
  shortest: (a, b) => a.minutes - b.minutes || b.date.localeCompare(a.date),
  longest: (a, b) => b.minutes - a.minutes || b.date.localeCompare(a.date),
};

/** The groups open at first: the two most asked (the others open under the hand, and say what is chosen in them). */
const OPEN = new Set(['topic', 'kind']);

/**
 * Writing's filter: beside the list, a search of the notes and every property to choose them by (a topic, a type,
 * a project, what a note includes, its reading time, its year), each choice with how many notes it would show
 * given the others; over the list, how many it shows and the order it is in. Within a property any choice will do;
 * between properties, every one must. The list is the page's own markup (WritingIndex): this only hides the rows
 * that do not pass, orders them, and says when none does. What is chosen is kept in the address, so it can be
 * shared. However many choices a property comes to have, its group stays short: its five most used and any chosen,
 * the rest under "Show all", and a long group shown whole has a search of its own (./filter-list); a folded group
 * names what is chosen in it. On a phone the choices fold under one button. Without a script there is nothing to choose and every note
 * is listed (the controls are shown only where a script runs: html.js).
 */
export function NoteFilter({ facets, rows }: { facets: Facet[]; rows: Row[] }) {
  const query = useSyncExternalStore(never, address, () => '');
  const [picked, setPicked] = useState<Picked | undefined>(undefined);
  const [sort, setSort] = useState<Sort | undefined>(undefined);
  const [words, setWords] = useState('');
  const [open, setOpen] = useState(false);
  // (which groups are shown whole, and what each long group's own search holds)
  const [full, setFull] = useState<Record<string, boolean>>({});
  const [finds, setFinds] = useState<Record<string, string>>({});

  // (what the reader chose, else what the address names, else nothing: every note, newest first)
  const named = new URLSearchParams(query);
  const now: Picked =
    picked ??
    Object.fromEntries(
      facets.map((f) => [f.id, (named.get(f.id)?.split(',') ?? []).filter((v) => f.options.some((o) => o.id === v))]),
    );
  const asked = named.get('sort') as Sort | null;
  const order: Sort = sort ?? (asked && SORTS.includes(asked) ? asked : 'newest');
  const terms = words.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = rows.filter((r) => passes(r, now, terms));
  const chosen = Object.values(now).reduce((n, v) => n + v.length, 0);
  const passing = shown.map((r) => r.key).join('\n');

  // the rows that pass stay, in the order chosen; the others are hidden; "No note matches." when none does
  useEffect(() => {
    const keep = new Set(passing ? passing.split('\n') : []);
    const place = new Map([...rows].sort(ORDER[order]).map((r, i) => [r.key, i]));
    for (const el of document.querySelectorAll<HTMLElement>('[data-notes] > [data-note]')) {
      const key = el.dataset.note!;
      el.hidden = !keep.has(key);
      el.style.order = String(place.get(key) ?? 0);
    }
    const none = document.querySelector<HTMLElement>('[data-none]');
    if (none) none.hidden = keep.size > 0;
  }, [passing, rows, order]);

  const keep = (next: Picked, nextSort: Sort) => {
    const url = new URL(location.href);
    for (const f of facets) {
      if (next[f.id]?.length) url.searchParams.set(f.id, next[f.id]!.join(','));
      else url.searchParams.delete(f.id);
    }
    if (nextSort === 'newest') url.searchParams.delete('sort');
    else url.searchParams.set('sort', nextSort);
    history.replaceState(history.state, '', url);
  };
  const toggle = (facet: string, option: string) => {
    const was = now[facet] ?? [];
    const next = { ...now, [facet]: was.includes(option) ? was.filter((v) => v !== option) : [...was, option] };
    setPicked(next);
    keep(next, order);
  };
  const clear = () => {
    const next = Object.fromEntries(facets.map((f) => [f.id, []]));
    setPicked(next);
    setWords('');
    keep(next, order);
  };
  const reorder = (s: Sort) => {
    setSort(s);
    keep(now, s);
  };

  const count = (facet: string, option: string) =>
    rows.filter((r) => r.values[facet]?.includes(option) && passes(r, now, terms, facet)).length;
  const say = (s: string, n: number) => s.replace('{n}', String(n)).replace('{total}', String(rows.length));

  return (
    <>
      <div className={styles.tools} data-js-only="">
        <p className={styles.count} role="status">
          {shown.length === rows.length ? say(writing.list.every, 0) : say(writing.list.shown, shown.length)}
        </p>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="note-choices"
          onClick={() => setOpen((o) => !o)}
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

      <aside className={styles.side} aria-label={writing.filter.title} data-js-only="">
        <div className={styles.sideHead}>
          <p>{writing.filter.title}</p>
          {chosen || words ? (
            <button type="button" className={styles.clear} onClick={clear}>
              {writing.filter.clear}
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
            onChange={(e) => setWords(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className={styles.choices} id="note-choices" data-open={open ? '' : undefined}>
          {facets.map((f) => {
            const on = now[f.id] ?? [];
            const whole = Boolean(full[f.id]);
            const list = shortList(f.options, on, whole, finds[f.id]);
            const picked = f.options.filter((o) => on.includes(o.id)).map((o) => o.label);
            return (
              <details key={f.id} className={styles.group} open={OPEN.has(f.id)}>
                <summary>
                  <span>{f.label}</span>
                  {on.length ? <span className={styles.badge}>{on.length}</span> : null}
                  <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                    <path d="M3 4.5 6 7.5 9 4.5" />
                  </svg>
                  {picked.length ? <span className={styles.picked}>{picked.join(', ')}</span> : null}
                </summary>
                {whole && f.options.length > FIND_FROM ? (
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
                <ul role="list" aria-label={f.label} id={`choices-${f.id}`}>
                  {list.map((o) => {
                    const n = count(f.id, o.id);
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
                {folds(f.options.length) ? (
                  <button
                    type="button"
                    className={styles.more}
                    aria-expanded={whole}
                    aria-controls={`choices-${f.id}`}
                    onClick={() => {
                      setFull((v) => ({ ...v, [f.id]: !whole }));
                      if (whole) setFinds((v) => ({ ...v, [f.id]: '' }));
                    }}
                  >
                    {whole ? writing.filter.less : writing.filter.more.replace('{n}', String(f.options.length))}
                  </button>
                ) : null}
              </details>
            );
          })}
        </div>
      </aside>
    </>
  );
}

/** The phone's "Filters" button: three lines narrowing, drawn. */
const Funnel = () => (
  <svg className={styles.funnel} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M3 5.5h14M5.5 10h9M8 14.5h4" />
  </svg>
);
