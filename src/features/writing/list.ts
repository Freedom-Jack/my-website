/**
 * The Journal's list, as data: what one post is to the list (an Entry: what the build's index of posts holds,
 * /writing/notes.json), the orders it can be read in, and the address that keeps the order. The server
 * (WritingIndex, the index's route) and the browser (NoteList) read the same module. Plain data and pure functions:
 * nothing here reads a file or the page.
 */

/** How many posts a page of the list shows: the page draws this many, and "Show more" adds as many again. */
export const PAGE_SIZE = 8;

/** A post as the list knows it. Its address is /writing/<slug>/. */
export interface Entry {
  slug: string;
  title: string;
  /** published, YYYY-MM-DD */
  date: string;
  minutes: number;
  /** its place in the series, the first published 1 (it breaks ties between posts of one day) */
  order: number;
  topic?: string;
  kind?: string;
}

export const SORTS = ['newest', 'oldest', 'shortest', 'longest'] as const;
export type Sort = (typeof SORTS)[number];

export const ORDER: Record<Sort, (a: Entry, b: Entry) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.order - a.order,
  oldest: (a, b) => a.date.localeCompare(b.date) || a.order - b.order,
  shortest: (a, b) => a.minutes - b.minutes || b.date.localeCompare(a.date) || b.order - a.order,
  longest: (a, b) => b.minutes - a.minutes || b.date.localeCompare(a.date) || b.order - a.order,
};

/** The order an address names (?sort=oldest); newest first when it names none, or one this list does not know. */
export function sortOf(search: string): Sort {
  const s = new URLSearchParams(search).get('sort') as Sort | null;
  return s && SORTS.includes(s) ? s : 'newest';
}

/** The address's query for an order (its other keys left as they were; newest first is the plain address). */
export function withSort(search: string, sort: Sort): string {
  const q = new URLSearchParams(search);
  if (sort === 'newest') q.delete('sort');
  else q.set('sort', sort);
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Does an address ask for another order than newest first? The page's own script asks the same of the address
 *  before its first paint (WritingIndex), by this pattern's source. */
export const ASKS = /[?&]sort=(?!newest(?:&|$))/;
export const asksOf = (search: string) => ASKS.test(search);
