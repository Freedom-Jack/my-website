import { journal, type JournalEntry } from '../../content/journal.ts';

type Pictured = Pick<JournalEntry, 'draft' | 'picture'>;

/**
 * The addresses of pictures that only unpublished Journal entries use.
 *
 * A file under public/ answers at its address whether or not a page shows it. A build that is not for review
 * withholds these (next.config.ts) until the author publishes the entry, and `check:public` asks for each.
 */
export function draftOnlyPictures(posts: readonly Pictured[] = journal): string[] {
  const published = new Set(posts.flatMap((post) => (post.draft || !post.picture ? [] : [post.picture.src])));
  const drafted = posts.flatMap((post) => (post.draft && post.picture ? [post.picture.src] : []));
  return [...new Set(drafted)].filter((src) => !published.has(src));
}
