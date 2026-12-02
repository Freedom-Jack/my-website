import type { PageWords } from './types';

/**
 * The Journal (/writing/: the page was Writing, then Notes; its address and its files keep the first name) and a
 * post's page. The posts themselves: content/writing/*.mdx.
 */
export const writing = {
  meta: {
    title: 'Qijin (Jack) Xu · Journal',
    description:
      'The journal of Qijin (Jack) Xu: articles, thoughts and short posts, on building AI systems and on life away from the work.',
  },
  title: 'Journal',
  /** Under the title. New words in his voice, for Jack's approval (NEW-WORDS.md). */
  intro: 'Articles, thoughts and short posts, on the work and on life away from it.',

  /** What a post is about (its front matter's `topic`). New words, for Jack's approval (NEW-WORDS.md). */
  topics: { agents: 'Agents', evaluation: 'Evaluation', site: 'This site' } as Record<string, string>,
  /** What kind of post it is (its front matter's `kind`): an article, a thought, a story, or one of the work's own
   *  kinds. New words, for Jack's approval (NEW-WORDS.md). */
  kinds: {
    article: 'Article',
    thought: 'Thought',
    story: 'Story',
    explainer: 'Explainer',
    experiment: 'Experiment',
    fix: 'Fix',
  } as Record<string, string>,

  /** The Journal's head: one post featured (`featured`, the label over it; `read`, the way to it), then every post
   *  as a compact list (`list`): its heading, the columns' names, how many there are, and the order it is in. New
   *  words, for Jack's approval (NEW-WORDS.md). */
  featured: 'Featured',
  read: 'Read the post',
  list: {
    title: 'All posts',
    every: '{total} posts',
    one: '1 post',
    /** while the index of every post is on its way (another order, or "Show more", before it has come) */
    finding: 'Finding the posts…',
    /** "Show 8 more" ({n}: how many it adds) */
    more: 'Show {n} more',
    /** without a script: the numbered pages of the list (`pages` is read out), and a page's name in its title */
    pages: 'More posts',
    newer: 'Newer posts',
    older: 'Older posts',
    page: 'Page {n}',
    sort: {
      label: 'Sort',
      newest: 'Newest first',
      oldest: 'Oldest first',
      shortest: 'Shortest first',
      longest: 'Longest first',
    },
    columns: { title: 'Title', kind: 'Type', topic: 'Topic', read: 'Read', date: 'Date' },
  },
  /** "2 min read" ({n}: the minutes); "2 min", in the list. */
  minutes: '{n} min read',
  min: '{n} min',

  /** A post, on its own page: over its words the byline and a way to share it (`share`: copy its address, or go to
   *  where it is discussed); beside them its facts (`facts`, "About this post": when it was published and updated,
   *  its type and topic, its length, the project it came from, its commits and what they changed, where it is
   *  discussed; each only where the post has it) and its sections (`contents`); its number ("No. 4") on LinkedIn's
   *  slides only; at its end his name (and "after the work," for a post from the work) and its days, and its seals:
   *  his own and one carved with each commit's hash (`commit`: what a seal's slip says). New words, for Jack's
   *  approval (NEW-WORDS.md). */
  series: { no: 'No.', name: 'Journal' },
  share: { copy: 'Copy link', copied: 'Link copied', linkedin: 'Discuss on LinkedIn' },
  facts: {
    label: 'About this post',
    published: 'Published',
    kind: 'Type',
    topic: 'Topic',
    length: 'Length',
    words: '{n} words',
    from: 'Project',
    commits: 'Commits',
    changes: 'Changes',
    discussed: 'Discussed',
    linkedin: 'LinkedIn',
  },
  contents: 'On this page',
  from: 'from',
  after: 'after the work,',
  commit: { label: 'Commit', file: 'file', files: 'files' },

  /** LinkedIn (tools/post.ts linkedin): a post goes there as itself, its words and its slides (a document post:
   *  the note unrolled as one handscroll across five pages, features/writing/slides), and the address of its page on
   *  the site follows in the first comment ({url}; a link in the post itself is shown to fewer people). `unroll`
   *  stands on the first slide, after the series' name (`series.name`); `sealed` on the last ({commits}:
   *  "ca6fcf5 and 8aff6b6"). New words, for Jack's
   *  approval (NEW-WORDS.md). */
  linkedin: { comment: 'On my site, with the others: {url}', unroll: 'Unroll', sealed: 'sealed with {commits}' },

  /** The RSS feed (/writing/feed.xml). */
  feed: {
    title: 'Qijin Xu · Journal',
    description: 'Articles, thoughts and short posts by Qijin Xu.',
    /** The quiet link at the page's end, in the record's voice. */
    link: 'RSS feed',
  },
} satisfies PageWords & Record<string, unknown>;
