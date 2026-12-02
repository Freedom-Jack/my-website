/**
 * A long property's choices in the filter (features/writing/NoteList): its sheet scrolls, and past FIND_FROM choices
 * it has a search of its own, which keeps the chosen in view whatever is typed.
 */

/** A property with more choices than this gets a search of its own. */
export const FIND_FROM = 8;

export function found<T extends { id: string; label: string }>(options: T[], chosen: string[], find = ''): T[] {
  const w = find.trim().toLowerCase();
  return w ? options.filter((o) => chosen.includes(o.id) || o.label.toLowerCase().includes(w)) : options;
}
