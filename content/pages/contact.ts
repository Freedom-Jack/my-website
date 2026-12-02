import type { PageWords } from './types';

/**
 * Contact (/contact/): a plain invitation, about anything, not only work or AI (his word, 2026-12-02: "Dont make it
 * read only about AI man, just a netural message"), and every way to reach him. No "hiring" language (his employer
 * can read the site). No form: he keeps the email (2026-12-01). No city, no time zone: where he lives is not on the
 * site (his word, 2026-12-01). The address and the profiles come from content/resume.json (through content/site.ts).
 */
export const contact = {
  meta: {
    title: 'Qijin (Jack) Xu · Contact',
    description:
      'Write to Qijin (Jack) Xu about work, an idea, a question, or just to say hello: qxjack@gmail.com, LinkedIn, GitHub and his résumé.',
  },
  title: 'Contact',
  /** NEW WORDS (for Jack, 2026-12-02): a neutral invitation, at his word. */
  intro: 'Work, an idea, a question, or just to say hello: I’m always glad to hear from you.',
  /** DRAFT (for Jack): the one response line, under the invitation. */
  response: 'I read everything and answer within a week.',
  copy: { label: 'Copy', done: 'Copied' },
  /** Every way to reach him, one ruled row each, in this order: its label (the row's value is the address itself). */
  ways: { email: 'Email', linkedin: 'LinkedIn', github: 'GitHub', resume: 'Résumé' },
} satisfies PageWords & Record<string, unknown>;
