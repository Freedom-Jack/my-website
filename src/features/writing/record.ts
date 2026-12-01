import { dayRange, longDate } from '@/lib/dates';
import type { NoteMeta } from './notes';

/** A note's record in words, the same on its sheet, its page and its card (plain: no markup). */

const short = (sha: string) => sha.slice(0, 7);

/** "ca6fcf5..8aff6b6": the first and the last of its commits by date (or the one); '' without commits. */
export function commitSpan(note: NoteMeta): string {
  const cs = [...(note.from?.commits ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  if (!cs.length) return '';
  return cs.length === 1 ? short(cs[0]!.sha) : `${short(cs[0]!.sha)}..${short(cs.at(-1)!.sha)}`;
}

/** The days of its work: its commits' span ("November 22 to 23, 2026"), else the day it was published. */
export function workDays(note: NoteMeta): string {
  const ds = (note.from?.commits ?? []).map((c) => c.date).sort();
  return ds.length ? dayRange(ds[0]!, ds.at(-1)!) : longDate(note.published);
}
