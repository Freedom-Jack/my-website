import { writing } from '@content/pages/writing';

/**
 * Writing's list, as data: what one note is to the list and its filter (an Entry: what the build's index of notes
 * holds, /writing/notes.json), the properties it is chosen by, declared once, and the list's own logic (what passes
 * the filter, the orders, the address). The server (WritingIndex, the index's route) and the browser (NoteList) read
 * the same module, so a property added here is offered by the filter, counted, kept in the address and carried by
 * the index with no other change. Plain data and pure functions: nothing here reads a file or the page.
 */

/** How many notes a page of the list shows: the page draws this many, and "Show more" adds as many again. */
export const PAGE_SIZE = 8;

/** A note as the list knows it. Its address is /writing/<slug>/. */
export interface Entry {
  slug: string;
  title: string;
  /** its line (front matter `description`) */
  line: string;
  /** published, YYYY-MM-DD */
  date: string;
  minutes: number;
  /** its place in the series, the first published 1 (it breaks ties between notes of one day) */
  order: number;
  topic?: string;
  kind?: string;
  /** the repository it came from */
  project?: string;
  includes: string[];
  /** its band of reading time (content/pages/writing.ts `lengths`) */
  length: string;
  year: string;
}

/** A property a note is chosen by. */
export interface Property {
  /** its key in the address (?topic=agents,evaluation) */
  id: string;
  label: string;
  /** a note's values of it */
  of: (e: Entry) => string[];
  /** a value's words */
  name: (value: string) => string;
  /** its choices' order: by how many notes have them (most first), in a given order, or the newest first */
  order: 'use' | 'newest' | readonly string[];
}

const one = (v: string | undefined) => (v ? [v] : []);

export const PROPERTIES: readonly Property[] = [
  {
    id: 'topic',
    label: writing.filter.by.topic,
    of: (e) => one(e.topic),
    name: (v) => writing.topics[v] ?? v,
    order: 'use',
  },
  {
    id: 'kind',
    label: writing.filter.by.kind,
    of: (e) => one(e.kind),
    name: (v) => writing.kinds[v] ?? v,
    order: 'use',
  },
  { id: 'project', label: writing.filter.by.project, of: (e) => one(e.project), name: (v) => v, order: 'use' },
  {
    id: 'includes',
    label: writing.filter.by.includes,
    of: (e) => e.includes,
    name: (v) => writing.includes[v] ?? v,
    order: Object.keys(writing.includes),
  },
  {
    id: 'length',
    label: writing.filter.by.length,
    of: (e) => [e.length],
    name: (v) => writing.lengths.find((l) => l.id === v)?.label ?? v,
    order: writing.lengths.map((l) => l.id),
  },
  { id: 'year', label: writing.filter.by.year, of: (e) => [e.year], name: (v) => v, order: 'newest' },
];

/** A property as the filter offers it: its choices, in order, each with how many notes have it in all. */
export interface Facet {
  id: string;
  label: string;
  options: { id: string; label: string; total: number }[];
}

/** Every property some note has, its choices in their order (only what some note has is offered). */
export function facetsOf(entries: readonly Entry[]): Facet[] {
  return PROPERTIES.map((p) => {
    const used = new Map<string, number>();
    for (const e of entries) for (const v of p.of(e)) used.set(v, (used.get(v) ?? 0) + 1);
    let ids = [...used.keys()];
    if (p.order === 'use') ids.sort((a, b) => used.get(b)! - used.get(a)! || p.name(a).localeCompare(p.name(b)));
    else if (p.order === 'newest') ids.sort().reverse();
    else ids = p.order.filter((id) => used.has(id));
    return {
      id: p.id,
      label: p.label,
      options: ids.map((id) => ({ id, label: p.name(id), total: used.get(id)! })),
    };
  }).filter((f) => f.options.length > 0);
}

/** What is chosen: for each property, its chosen values. */
export type Picked = Record<string, string[]>;
export const SORTS = ['newest', 'oldest', 'shortest', 'longest'] as const;
export type Sort = (typeof SORTS)[number];

export const ORDER: Record<Sort, (a: Entry, b: Entry) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.order - a.order,
  oldest: (a, b) => a.date.localeCompare(b.date) || a.order - b.order,
  shortest: (a, b) => a.minutes - b.minutes || b.date.localeCompare(a.date) || b.order - a.order,
  longest: (a, b) => b.minutes - a.minutes || b.date.localeCompare(a.date) || b.order - a.order,
};

/** The words a search looks in: its title, its line, and its properties' words. */
const texts = new WeakMap<Entry, string>();
export function searchText(e: Entry): string {
  let t = texts.get(e);
  if (t === undefined) {
    t = [e.title, e.line, ...PROPERTIES.flatMap((p) => p.of(e).map(p.name))].join(' ').toLowerCase();
    texts.set(e, t);
  }
  return t;
}

/** A search's words. */
export const termsOf = (words: string) => words.toLowerCase().split(/\s+/).filter(Boolean);

/** Does a note pass every chosen property (but `except`: a choice's own count ignores its own property) and the
 *  search? Within a property any chosen value will do; between properties, every one must. */
export function passes(e: Entry, picked: Picked, terms: readonly string[], except?: string): boolean {
  for (const p of PROPERTIES) {
    const chosen = picked[p.id];
    if (p.id === except || !chosen?.length) continue;
    const has = p.of(e);
    if (!chosen.some((v) => has.includes(v))) return false;
  }
  if (!terms.length) return true;
  const text = searchText(e);
  return terms.every((w) => text.includes(w));
}

/** The keys a choice or an order is kept under in the address. */
export const ADDRESS_KEYS = [...PROPERTIES.map((p) => p.id), 'sort'];

/** What an address names (?topic=agents,evaluation&sort=oldest): only values some note has, and a known order. */
export function readAddress(search: string, facets: readonly Facet[]): { picked: Picked; sort: Sort } {
  const q = new URLSearchParams(search);
  const picked: Picked = {};
  for (const f of facets) {
    const v = (q.get(f.id)?.split(',') ?? []).filter((id) => f.options.some((o) => o.id === id));
    if (v.length) picked[f.id] = v;
  }
  const s = q.get('sort') as Sort | null;
  return { picked, sort: s && SORTS.includes(s) ? s : 'newest' };
}

/** The address's query for a choice and an order (the others of its keys left as they were). */
export function writeAddress(search: string, picked: Picked, sort: Sort): string {
  const q = new URLSearchParams(search);
  for (const p of PROPERTIES) {
    if (picked[p.id]?.length) q.set(p.id, picked[p.id]!.join(','));
    else q.delete(p.id);
  }
  if (sort === 'newest') q.delete('sort');
  else q.set('sort', sort);
  const s = q.toString().replace(/%2C/g, ',');
  return s ? `?${s}` : '';
}

/** Does an address ask for anything but the list as it stands (newest first, nothing chosen)? The page's own
 *  script asks the same of the address before its first paint (WritingIndex), by this pattern's source. */
export const ASKS = new RegExp(`[?&](${ADDRESS_KEYS.join('|')})=`);
export const asksOf = (search: string) => ASKS.test(search);
