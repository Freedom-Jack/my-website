/**
 * New first-person copy is for local review. The public build omits it until
 * approval. Keep the drafts and their disposition in NEW-WORDS.md.
 */
export const reviewing = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_INK_QA === '1';

export const noteWord = 'slowly';
export const interests = reviewing
  ? 'Basketball, Arknights, and very long {xianxia novels.}'
  : 'Basketball, Arknights, and long {xianxia novels.}';

export const coverChoice = reviewing
  ? 'Of the three covers for Wuthering Waves, I kept the one with the Chinese title.'
  : 'The Wuthering Waves cover keeps the Chinese title from the 2024 launch film.';
