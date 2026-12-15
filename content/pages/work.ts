import type { PageWords } from './types';

/** Shared labels for Work. The four-project selection is dated in content/projects/. */
export const work = {
  meta: {
    title: 'Qijin (Jack) Xu · Work',
    description:
      'Projects by Qijin Xu in AI memory, stock news, prompt evaluation and rule extraction, with technical writing and project notes.',
  },
  title: 'Work',
  intro: 'Projects',
  ask: 'Questions',
  jump: 'Questions about this work',
  asOf: 'Snapshot from {date}',
  copyArticle: 'Copy article URL',
  inArticle: 'In this article',
  beginning: 'Opening',
  closeArticle: 'Close article',
  backToQuestion: 'Back to question',
  copyRepo: 'Copy URL',
  forProject: '{action} for {name}',
  open: {
    title: 'Selected projects',
    states: {
      idea: 'Idea',
      prototype: 'Prototype',
      building: 'In development',
      'in-use': 'In use',
      resting: 'Resting',
      finished: 'Finished',
    },
    repo: 'Repository',
    try: 'Try it',
    about: 'Read more',
  },
  writing: 'Longer writing',
  archive: {
    label: 'Archived draft',
    note: 'This case is awaiting review. Its narrative and figures are unverified.',
    show: 'Read the archived draft',
  },
  diagram: { steps: 'Read as steps' },
} satisfies PageWords & Record<string, unknown>;
