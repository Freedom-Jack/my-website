import type { PageWords } from './types';

/** Personal interests and the collection only. Keep both independent of current job titles. */
export const home = {
  meta: {
    title: 'Qijin (Jack) Xu · Personal site',
    description: 'Qijin Xu’s personal site. Basketball, Arknights, xianxia novels and a line of poetry by Su Shi.',
    modified: '2026-12-12',
  },

  /** A dated collection, not a promise of recent activity. The covers expand in place. */
  games: {
    title: 'Game shelf',
    month: '2026-12',
    together: [
      { name: 'Arknights', slug: 'arknights', credit: 'Yostar · Half-year anniversary, 2020' },
      {
        name: 'Wuthering Waves',
        slug: 'wuthering-waves',
        credit: 'Kuro Games · Art for the launch film Waking of a World, May 2024',
      },
      { name: 'Azur Promilia', slug: 'azur-promilia', credit: 'Manjuu · Launch artwork' },
    ],
    go: 'Online · China servers',
    lately: 'On console',
    console: [
      { name: 'Grand Theft Auto VI', slug: 'grand-theft-auto-vi', credit: 'Rockstar Games · Cover art' },
      { name: 'Black Myth: Wukong', slug: 'black-myth-wukong', credit: 'Game Science · Cover art' },
      { name: 'Phantom Blade Zero', slug: 'phantom-blade-zero', credit: 'S-GAME · Title artwork' },
      { name: 'Brotato', slug: 'brotato', credit: 'Seaven Studio · Store artwork' },
      { name: 'Monster Hunter: World', slug: 'monster-hunter-world', credit: 'Capcom · Launch artwork' },
    ],
  },
} satisfies PageWords & Record<string, unknown>;
