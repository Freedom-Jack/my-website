'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { writing } from '@content/pages/writing';
import { ORDER, PAGE_SIZE, SORTS, asksOf, sortOf, withSort, type Entry, type Sort } from './list';
import { SortMenu } from './SortMenu';
import styles from './writing.module.css';

/** The address's query (?sort=oldest), read in the browser only. */
const address = () => location.search;
const never = () => () => {};

/** "Nov 26, 2026": the list's dates, short. */
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${SHORT[m! - 1]} ${d}, ${y}`;
};
/** The build's index of posts, asked for once a page load, by its address (a failed request is asked again). */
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

/** One post's row (a .ledger__row): its title alone (Jack, 2026-12-02: "just the title"), then its type, topic,
 *  reading time and date. */
function Row({ e }: { e: Entry }) {
  return (
    <li className={`ledger__row ${styles.note}`} data-note={e.slug} data-topic={e.topic} data-kind={e.kind}>
      <Link href={`/writing/${e.slug}/`} prefetch={false} className={`ledger__to ${styles.noteTitle}`}>
        {e.title}
      </Link>
      <span className={styles.props}>
        <span className={styles.prop}>{e.kind ? writing.kinds[e.kind] : null}</span>
        <span className={styles.prop}>{e.topic ? writing.topics[e.topic] : null}</span>
        <span className={`${styles.prop} ${styles.read}`}>{writing.min.replace('{n}', String(e.minutes))}</span>
        <time className={`${styles.prop} ${styles.date}`} dateTime={e.date}>
          {shortDate(e.date)}
        </time>
      </span>
    </li>
  );
}

/**
 * The Journal's list. The page is drawn with its own few posts (`first`, a page of the list: the newest, or a
 * numbered page's), so it weighs the same however many posts there are. Every post is in the build's index
 * (/writing/notes.json, by the tag the page was built with: `index`), which is asked for once, only when the reader
 * turns to the order or "Show more", or when the address asks for another order; from then on the order and "Show
 * more" are in the browser, and instant. The order is kept in the address's query (never its path: a new path is a
 * new page here, and the painting would travel), so it can be shared; a shared order is made before the page's first
 * paint (WritingIndex's script hides the list until it is). The list lies on its own sheet (a ledger:
 * styles/leaves.css). Without a script the page's posts are listed whole and the numbered pages lead on (`children`).
 */
export function NoteList({
  first,
  offset = 0,
  total,
  index,
  children,
}: {
  first: Entry[];
  /** where `first` begins in the whole list, newest first (a numbered page's) */
  offset?: number;
  total: number;
  index: string;
  children?: ReactNode;
}) {
  const query = useSyncExternalStore(never, address, () => '');
  const [all, setAll] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sort, setSort] = useState<Sort | undefined>(undefined);
  const [limit, setLimit] = useState<number | undefined>(undefined);

  // the index, asked for once (the request is kept: a page come back to has it at once)
  const load = useCallback(() => {
    if (all) return;
    indexAt(index).then(setAll, () => setFailed(true));
  }, [index, all]);

  // (an address that asks for another order asks for the index at once; once this list has read the address, the
  // page's own hiding of it before the first paint is over: it hides itself from here while the index is on its way)
  useEffect(() => {
    if (query !== location.search) return;
    if (asksOf(query)) load();
    document.documentElement.classList.remove('notes-pending');
  }, [query, load]);

  // (what the reader chose, else what the address names, else newest first)
  const order = sort ?? sortOf(query);
  const active = order !== 'newest';
  const pending = active && !all && !failed;

  // the posts, in order: from the index once it is here, else (before it, or if it never comes) the page's own
  const ordered = [...(all ?? first)].sort(ORDER[order]);
  const from = all && !active ? offset : 0;
  const shown = all ? ordered.slice(from, from + (limit ?? (active ? PAGE_SIZE : first.length))) : ordered;
  const left = (all ? ordered.length : active ? 0 : total - offset) - from - shown.length;

  const reorder = (s: Sort) => {
    load();
    setSort(s);
    setLimit(undefined);
    history.replaceState(history.state, '', `${location.pathname}${withSort(location.search, s)}${location.hash}`);
  };
  const more = () => {
    load();
    setLimit(shown.length + PAGE_SIZE);
  };
  const status = pending
    ? writing.list.finding
    : total === 1
      ? writing.list.one
      : writing.list.every.replace('{total}', String(total));
  const c = writing.list.columns;

  return (
    <>
      <div className={styles.tools} data-js-only="" onPointerEnter={load} onFocus={load}>
        <p className={styles.count} role="status">
          {status}
        </p>
        <SortMenu
          label={writing.list.sort.label}
          value={order}
          options={SORTS.map((id) => ({ id, label: writing.list.sort[id] }))}
          onChange={reorder}
        />
      </div>

      <div className={styles.list}>
        {/* the posts' sheet (styles/leaves.css .ledger): the columns' names, then a row a post */}
        <div className="ledger">
          <div className={`ledger__head ${styles.head}`} aria-hidden="true">
            <span>{c.title}</span>
            <span>{c.kind}</span>
            <span>{c.topic}</span>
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
        </div>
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
