/**
 * Short entries, newest first. Keep the id stable for feed readers.
 * The text and dates below are samples for review, not published posts.
 * Set draft to false only after the author approves both the words and the date.
 */
export interface JournalEntry {
  id: string;
  date: string;
  paragraphs: string[];
  draft: boolean;
  picture?: { src: string; width: number; height: number; alt: string; caption: string };
}

export const journal: JournalEntry[] = [
  {
    id: 'in-the-air',
    picture: {
      src: '/images/desk/half-second.svg',
      width: 640,
      height: 384,
      alt: 'A basketball hangs above the hoop against blue mountain ridges at dusk.',
      caption: 'Above the rim',
    },
    date: '2026-12-12',
    paragraphs: ['That half second after a shot, when everyone on the court looks up.'],
    draft: true,
  },
  {
    id: 'long-and-short',
    date: '2026-12-12',
    paragraphs: ['I like my xianxia novels very long and my posts very short.'],
    draft: true,
  },
  {
    id: 'one-more',
    date: '2026-11-26',
    paragraphs: ['One more chapter.'],
    draft: true,
  },
  {
    id: 'mountains',
    date: '2026-11-21',
    paragraphs: ['I keep changing this page. The mountains get to stay.'],
    draft: true,
  },
];
