/**
 * How many of a group's choices the filter shows (features/writing/NoteFilter), so that a group stays short however
 * many topics, projects or years there come to be: its first few (the server puts the most used first), and any
 * chosen further down; all of them under "Show all"; and, in a long group shown whole, only those its own search
 * finds (the chosen stay).
 */

/** Choices shown before "Show all". */
export const SHOW = 5;
/** A group longer than this gets a search of its own when shown whole. */
export const FIND_FROM = 8;

/** Is a group long enough to fold (one more than SHOW is shown whole rather than behind "Show all 6")? */
export const folds = (count: number) => count > SHOW + 1;

export function shortList<T extends { id: string; label: string }>(
  options: T[],
  chosen: string[],
  whole: boolean,
  find = '',
): T[] {
  if (whole) {
    const w = find.trim().toLowerCase();
    return w ? options.filter((o) => chosen.includes(o.id) || o.label.toLowerCase().includes(w)) : options;
  }
  if (!folds(options.length)) return options;
  return options.filter((o, i) => i < SHOW || chosen.includes(o.id));
}
