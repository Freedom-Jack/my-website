import type { PageWords } from './types';

/**
 * Notes (/writing/: the page was Writing; its address and its files keep the old name) and a note's page. The notes
 * themselves: content/writing/*.mdx.
 */
export const writing = {
  meta: {
    title: 'Qijin (Jack) Xu · Notes',
    description:
      'Notes by Qijin (Jack) Xu on building AI systems that work outside the demo: AI agents, RAG, and the production systems around them.',
  },
  title: 'Notes',
  /** Under the title. New words in his voice, for Jack's approval (NEW-WORDS.md). */
  intro:
    'Written after the work, the way scholars once wrote **colophons** after a painting. Each one is sealed with the commits it came from.',

  /** What a note is about (its front matter's `topic`). New words, for Jack's approval (NEW-WORDS.md). */
  topics: { agents: 'Agents', evaluation: 'Evaluation', site: 'This site' } as Record<string, string>,
  /** What kind of note it is (its front matter's `kind`). New words, for Jack's approval (NEW-WORDS.md). */
  kinds: { explainer: 'Explainer', experiment: 'Experiment', fix: 'Fix' } as Record<string, string>,
  /** What it carries besides its words (found in the note itself: its tally, its picture, a table, a quotation,
   *  code, the commits it is sealed with). New words, for Jack's approval (NEW-WORDS.md). */
  includes: {
    chart: 'A chart',
    picture: 'A picture',
    table: 'A table',
    quote: 'A quotation',
    code: 'Code',
    commits: 'Commits',
  } as Record<string, string>,
  /** How long it takes to read, in bands (`upTo` minutes; the last band has none). */
  lengths: [
    { id: '1', upTo: 1, label: '1 min' },
    { id: '2-3', upTo: 3, label: '2–3 min' },
    { id: '4-7', upTo: 7, label: '4–7 min' },
    { id: '8', label: '8 min or more' },
  ] as { id: string; upTo?: number; label: string }[],

  /** Writing's head: one note featured (`featured`, the label over it; `read`, the way to it), then every note as
   *  a compact list (`list`): its heading, the columns' names, how many it shows, the order it is in, and what it
   *  says when nothing matches; beside it the filter (`filter`): a search of the notes and what to choose them by,
   *  each choice with how many notes it would show. New words, for Jack's approval (NEW-WORDS.md). */
  featured: 'Featured',
  read: 'Read the note',
  list: {
    title: 'All notes',
    shown: '{n} of {total} notes',
    every: '{total} notes',
    none: 'No note matches.',
    /** while the index of every note is on its way (a choice made, or "Show more", before it has come) */
    finding: 'Finding the notes…',
    /** "Show 8 more" ({n}: how many it adds) */
    more: 'Show {n} more',
    /** without a script: the numbered pages of the list (`pages` is read out), and a page's name in its title */
    pages: 'More notes',
    newer: 'Newer notes',
    older: 'Older notes',
    page: 'Page {n}',
    sort: {
      label: 'Sort',
      newest: 'Newest first',
      oldest: 'Oldest first',
      shortest: 'Shortest first',
      longest: 'Longest first',
    },
    columns: { title: 'Title', kind: 'Type', topic: 'Topic', project: 'Project', read: 'Read', date: 'Date' },
  },
  filter: {
    title: 'Filter',
    open: 'Filters',
    clear: 'Clear all',
    search: 'Search the notes',
    /** what a property's row says when nothing in it is chosen; a long property's own search; the phone's sheet's
     *  way back to the list */
    any: 'All',
    find: 'Find…',
    done: 'Done',
    by: {
      topic: 'Topic',
      kind: 'Type',
      project: 'Project',
      includes: 'Includes',
      length: 'Reading time',
      year: 'Year',
    },
  },
  /** "2 min read" ({n}: the minutes); "2 min", in the list. */
  minutes: '{n} min read',
  min: '{n} min',

  /** A note, on its own page: beside its words its facts (`facts`, "About this note": when it was published and
   *  updated, its type and topic, its length, the project it came from, its commits and what they changed, where it is
   *  discussed; each only where the note has it) and its sections (`contents`); its number ("No. 4") on LinkedIn's slides only; at its end his
   *  name, "after the work," and the days of its commits, and its seals: his own and one carved with each commit's
   *  hash (`commit`: what a seal's slip says). New words, for Jack's approval (NEW-WORDS.md). */
  series: { no: 'No.', name: 'Notes' },
  facts: {
    label: 'About this note',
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

  /** LinkedIn (tools/post.ts linkedin): a note goes there as itself, its words and its slides (a document post:
   *  the note unrolled as one handscroll across five pages, features/writing/slides), and the address of its page on
   *  the site follows in the first comment ({url}; a link in the post itself is shown to fewer people). `unroll`
   *  stands on the first slide, after the series' name (`series.name`); `sealed` on the last ({commits}:
   *  "ca6fcf5 and 8aff6b6"). New words, for Jack's
   *  approval (NEW-WORDS.md). */
  linkedin: { comment: 'On my site, with the others: {url}', unroll: 'Unroll', sealed: 'sealed with {commits}' },

  /** The RSS feed (/writing/feed.xml). */
  feed: {
    title: 'Qijin Xu · Notes',
    description: 'Notes on building AI systems that work outside the demo.',
    /** The quiet link at the page's end, in the record's voice. */
    link: 'RSS feed',
  },
} satisfies PageWords & Record<string, unknown>;
