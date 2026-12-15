import { reviewing } from '../personal.ts';
import { site } from '../site.ts';
import type { PageWords } from './types';

export const about = {
  meta: {
    title: 'Qijin (Jack) Xu · About',
    description: 'Qijin Xu, also known as Jack. Wuxia and xianxia novels, games and a poem by Su Shi.',
  },
  title: 'About',
  hello: reviewing
    ? [`I’m ${site.name}.`, `I also go by ${site.goesBy}.`]
    : [`${site.name},`, `also known as ${site.goesBy}.`],
  signature: {
    guide: 'Find each mark in Su Shi’s poem.',
    seal: { reading: 'Xu', meaning: 'surname', location: 'In white on the seal below the left column.' },
    xu: {
      reading: 'xú',
      meaning: 'slowly',
      location: 'Second from the bottom in the left column, beside the red dot.',
    },
    xing: { reading: 'xíng', meaning: 'walk', location: 'Last in the left column, above the seal.' },
    line: ['Read down the right column, then the left. The last two characters, ', ', mean “walk slowly.”'],
  },
  outside: {
    line: reviewing ? 'I read both wuxia and xianxia.' : 'Qijin reads both wuxia and xianxia.',
    game: reviewing
      ? 'I’m on the Chinese servers for Wuthering Waves, Arknights and Azur Promilia.'
      : 'He plays Arknights, Wuthering Waves and Azur Promilia on China’s servers.',
    show: 'View the Wuthering Waves cover',
    hide: 'Hide the Wuthering Waves cover',
    alt: 'Wuthering Waves launch art with the Chinese title in white on the left.',
  },
} satisfies PageWords & Record<string, unknown>;
