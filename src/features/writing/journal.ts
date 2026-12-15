import { z } from 'zod';
import type { JournalEntry } from '@content/journal';

const entry = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  date: z.iso.date(),
  paragraphs: z.array(z.string().trim().min(1)).min(1),
  draft: z.boolean(),
  picture: z
    .object({
      // Only the site's own drawing may use SVG. Uploaded pictures must be raster images.
      src: z.union([
        z.literal('/images/desk/half-second.svg'),
        z.string().regex(/^\/(?:games|images)\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|png|jpe?g|avif)$/i),
      ]),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      alt: z.string().trim().min(1),
      caption: z.string().trim().min(1),
    })
    .optional(),
});

/** Publication is explicit. Several posts on one day keep the author's file order. */
export function entries(source: readonly JournalEntry[], includeDrafts = false): JournalEntry[] {
  const posts = z.array(entry).parse(source);
  const ids = new Set<string>();
  for (const { id } of posts) {
    if (ids.has(id)) throw new Error(`Duplicate journal entry: ${id}`);
    ids.add(id);
  }
  return posts.filter((post) => includeDrafts || !post.draft).sort((a, b) => b.date.localeCompare(a.date));
}

type Stamp = Pick<JournalEntry, 'date' | 'draft'>;

/** Repeating the date separates an approved entry from a draft on the same day. */
export function continuesDay(previous: Stamp | undefined, current: Stamp) {
  return previous?.date === current.date && previous.draft === current.draft;
}

export function byMonth(posts: readonly JournalEntry[]) {
  const months = new Map<string, JournalEntry[]>();
  for (const post of posts) {
    const month = post.date.slice(0, 7);
    const group = months.get(month);
    if (group) group.push(post);
    else months.set(month, [post]);
  }
  return [...months];
}

/** Keep the old essay GUIDs stable. Journal entries link to permanent in-page anchors. */
export function feedEntries(posts: readonly JournalEntry[]) {
  return entries(posts).map(({ id, date, paragraphs }) => ({
    href: `/writing/#entry-${id}`,
    title: paragraphs[0]!.length > 90 ? `${paragraphs[0]!.slice(0, 86).replace(/\s+\S*$/, '')}…` : paragraphs[0]!,
    description: paragraphs.join('\n\n'),
    published: date,
    modified: undefined,
  }));
}
