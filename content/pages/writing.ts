import type { PageWords } from './types';

/** Journal uses content/journal.ts. Long-form posts retain their original URLs and RSS. */
export const writing = {
  meta: {
    title: 'Qijin (Jack) Xu · Journal',
    description: 'Qijin Xu’s personal journal.',
  },
  title: 'Journal',
  draft: 'Unpublished draft',
  samples: 'Sample entries',
  sample: 'Draft',
  empty: 'No entries yet.',
  picture: {
    enlarge: 'Enlarge',
    explore: 'Explore ½ second',
    close: 'Close',
    play: 'Play ½ second',
    moment: 'Time in the shot',
    elapsed: '{time} seconds',
  },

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

  minutes: '{n} min read',
  min: '{n} min',

  /** A post, on its own page: over its words the byline and a way to share it (`share`: copy its address, or go to
   *  where it is discussed); beside them its facts (`facts`, "About this post": when it was published and updated,
   *  its type and topic, its length, the project it came from, its commits and what they changed, where it is
   *  discussed; each only where the post has it) and its sections (`contents`); its number ("No. 4") on LinkedIn's
   *  slides only; at its end his name (and "after the work," for a post from the work) and its days, and its seals:
   *  his own and one carved with each commit's hash (`commit`: what a seal's slip says). New words, for Jack's
   *  approval (NEW-WORDS.md). */
  series: { no: 'No.', name: 'Writing' },
  share: { copy: 'Copy link', copied: 'Link copied', linkedin: 'Discuss on LinkedIn' },
  facts: {
    label: 'About this post',
    published: 'Published',
    draftDate: 'Draft date',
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
    title: 'Qijin Xu · Journal and essays',
    description: 'Articles, thoughts and short posts by Qijin Xu.',
  },
} satisfies PageWords & Record<string, unknown>;
