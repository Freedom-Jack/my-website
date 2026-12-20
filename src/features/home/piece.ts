import cut from './written.json';

/**
 * WHAT HOME WRITES under its painting (./Written): the two lines of the poem across the room, or the line's last
 * two words as a title. The writing is artwork (public/inscriptions/written/, cut by a tool kept outside the
 * repository, as the sky's inscription is): a picture of the finished piece in the painting's wash, and the numbers
 * the page replays it from (each stroke's centre line, the brush's width along it, and when the brush is where).
 *
 * One switch, for one comparison: both pieces are built so they can be seen side by side
 * (NEXT_PUBLIC_HOME_WRITTEN=title builds the title; anything else the poem). The piece not chosen, and this
 * switch, go once the choice is made.
 */
export type WrittenPiece = 'poem' | 'title';
export const WRITTEN: WrittenPiece = process.env.NEXT_PUBLIC_HOME_WRITTEN === 'title' ? 'title' : 'poem';
/**
 * A third value of the same switch, for the same comparison (NEXT_PUBLIC_HOME_WRITTEN=sweep): a few large words
 * painted, not written, on one trail of a loaded brush across the room under the painting, its hairs splitting
 * into flying white where it runs fast or dry; the wash blooms behind the brush (./Swept). The poem stands in the sky as the title's version has it. The words are a placeholder: they are the
 * artwork's (written.json says how they are read aloud), and change with it.
 */
export const SWEEP = process.env.NEXT_PUBLIC_HOME_WRITTEN === 'sweep';

const DIR = '/inscriptions/written';
type Cut = { w: number; h: number; ms: number; cut: string; files: { name: string; width: number; height: number }[] };
const file = (c: Cut, name: string) => `${DIR}/${name}?v=${c.cut}`;
const sheet = (id: keyof typeof cut) => {
  const c: Cut = cut[id];
  return {
    width: c.w,
    height: c.h,
    ms: c.ms,
    data: file(c, `${id}.json`),
    src: file(c, c.files[0]!.name),
    srcSet: c.files.map((f) => `${file(c, f.name)} ${f.width}w`).join(', '),
  };
};

/** Each piece's sheets: `wide` on a laptop, `narrow` (where the piece has one) under the painting on a phone. */
export const SHEETS = {
  poem: { wide: sheet('poem-wide'), narrow: sheet('poem-narrow') },
  title: { wide: sheet('title'), narrow: null },
} as const;

/**
 * The sweep's artwork: the settled picture, on a sheet larger on every side than the row the line lies in (the
 * wash runs out into it), and the field the page plays it from, with the clock's numbers (ms).
 */
export const SWEPT = (() => {
  const c = cut.sweep;
  return {
    box: { w: c.w, h: c.h },
    sheet: c.sheet,
    ms: c.ms,
    tip: c.tip,
    tau: c.tau,
    dry: c.dry,
    dryWash: c.dryWash,
    src: file(c, c.files[0]!.name),
    srcSet: c.files.map((f) => `${file(c, f.name)} ${f.width}w`).join(', '),
    field: file(c, c.field.name),
    read: c.read,
  };
})();

/** How each piece is read aloud: its text alternative (content/inscriptions.ts holds the line's pinyin). */
export const READ = {
  poem: (pinyin: string) => pinyin,
  title: (pinyin: string) => pinyin.split(' ').slice(-2).join(' '),
};
