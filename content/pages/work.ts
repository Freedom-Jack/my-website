import type { PageWords } from './types';

/**
 * Projects (/work/, the river town): what he builds in the open, each project told by its own repository
 * (docs/SHOWCASE.md), then the six professional projects as one ruled list. The open projects' words are not here:
 * each one's are in its repository's `.showcase/project.json`, and the site's copy of them is
 * content/projects/snapshot.json. The six professional projects come from content/work/*.mdx (one file per case,
 * each its own page; Jack, 2026-12-02: they are "made up" and he will redo them: leave them until he does). This
 * file holds the page's own words.
 */
export const work = {
  meta: {
    title: 'Qijin (Jack) Xu · Projects',
    /** NEW WORDS (for Jack): what the page shows (the figures are the Résumé's) */
    description:
      'Projects by Qijin (Jack) Xu: his open projects, read from GitHub, and six projects built at scale: LLM agents, a RAG assistant, a fraud model, data platforms.',
  },
  /** NEW WORDS (for Jack): the page's name (it was "Work") */
  title: 'Projects',
  /** NEW WORDS (for Jack) */
  intro:
    'Some of what I build is in the open, and this page reads it from GitHub. Most of it runs in production at major banks and insurers, so that code is private.',

  /** 01: the open projects: the ones pinned on his GitHub profile. NEW WORDS (for Jack), all but the title and the
   *  way to GitHub, which is the tour of everything else. */
  open: {
    title: 'In the open',
    /** beside the section's name; {date} is the day the list was read */
    read: 'Read from GitHub, {date}',
    /** over the list of projects */
    heads: { project: 'Project', touched: 'Last commit' },
    /** where a project stands (its `state`) */
    states: {
      idea: 'An idea',
      prototype: 'Prototype',
      building: 'Building',
      'in-use': 'In use',
      resting: 'Resting',
      finished: 'Finished',
    },
    since: 'Since {year}',
    touched: 'Last commit {date}',
    repo: 'The repository',
    try: 'Try it',
    about: 'Read about it',
    /** the one control on a picture, for a screen reader */
    control: { play: 'Play', pause: 'Pause', again: 'Draw it again' },
    all: { label: 'All repositories on GitHub', href: 'https://github.com/Freedom-Jack' },
  },

  /** 02: the professional projects, as one ruled list: each row its title, what it is (the case's `summary`) and what runs
   *  live on its page. No years, roles or figures here: the Résumé keeps the record, this page shows the things. */
  index: {
    /** NEW WORDS (for Jack): the section's name. It was "For clients" ("for client feels low ... something ...
     *  impressive and more entrepeneur", 2026-12-02). */
    section: 'At scale',
    /** the list's own name, beside the section's */
    title: 'Six projects, newest first',
    intro:
      'Each project has its own page: what it was, what I did, and what changed. Where a public page exists, it’s linked.',
    /** NEW WORDS (for Jack): the names of the list's columns */
    heads: { project: 'Project', what: 'What it is', live: 'Live on this page' },
  },

  /** 03: "Under the hood" (its name and the pieces' names: content/pages/work-craft.ts; each piece's tie to its
   *  project: content/craft/hood.ts): the three live pieces of the projects at scale, shown together here. NEW WORDS
   *  (for Jack), all four: the section's sentence, the note at its end, the name over the pieces' list, and the word
   *  before the project a piece comes from. */
  hood: {
    intro:
      'Three working pieces of those projects, running in your browser: a grammar that holds a model’s output, this site’s search grading itself, and the record of where its words came from.',
    note: 'Runs in your browser',
    index: 'Three live pieces',
    from: 'From',
  },

  /** Under every brush diagram (the two cases that have one): its text equivalent, behind this fold. */
  diagram: { steps: 'Read as steps' },
} satisfies PageWords & Record<string, unknown>;
