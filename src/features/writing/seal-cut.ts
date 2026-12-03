import { SEAL_GLYPH, SEAL_STONE } from '../../components/ui/seal-shape.ts';

/**
 * A commit's seal, as data: the first eight characters of its hash carved in the stone of his own seal, white
 * strokes in the red (intaglio), read in two rows of four, as a scholar's seal carries his name. The hex digits are
 * square seal strokes on a 4 × 6 grid, with no diagonals; a corner is stepped where two would otherwise read alike
 * (D and 0, B and 8). Plain data, so the page (./seals), the cards and tools/post.ts carve the same seal.
 */
const HEX: Record<string, string> = {
  '0': 'M0 0H4V6H0Z',
  '1': 'M1 0H2.2V6M0 6H4',
  '2': 'M0 0H4V3H0V6H4',
  '3': 'M0 0H4V6H0M1.2 3H4',
  '4': 'M0 0V3.4H4M3 0V6',
  '5': 'M4 0H0V3H4V6H0',
  '6': 'M4 0H0V6H4V3H0',
  '7': 'M0 1.6V0H4V6',
  '8': 'M0 0H4V6H0ZM0 3H4',
  '9': 'M4 3H0V0H4V6H0',
  a: 'M0 6V0H4V6M0 3.2H4',
  b: 'M0 0H2.8V2.4H4V6H0ZM0 2.6H2.8',
  c: 'M4 0H0V6H4',
  d: 'M0 0H2.8V1.2H4V4.8H2.8V6H0Z',
  e: 'M4 0H0V6H4M0 3H3',
  f: 'M4 0H0V6M0 3H3',
};

/** One digit's strokes, placed at (x0, y0) and scaled (sx, sy) into the stone's 64 units. */
function digit(ch: string, x0: number, y0: number, sx: number, sy: number): string {
  const d = HEX[ch];
  if (!d) throw new Error(`a commit's seal: "${ch}" is not a hex digit`);
  const f = (n: number) => String(Math.round(n * 100) / 100);
  return d.replace(/([MHVL])([^MHVLZ]*)/g, (_, cmd: string, args: string) => {
    const n = args
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    if (cmd === 'H') return `H${f(x0 + n[0]! * sx)}`;
    if (cmd === 'V') return `V${f(y0 + n[0]! * sy)}`;
    const pts: string[] = [];
    for (let i = 0; i < n.length; i += 2) pts.push(`${f(x0 + n[i]! * sx)} ${f(y0 + n[i + 1]! * sy)}`);
    return cmd + pts.join(' ');
  });
}

/** The carving: eight digits in two rows of four, as one path (what tools/post.ts and the cards draw too). */
export function hashCut(sha: string): string {
  const h = sha.slice(0, 8).toLowerCase();
  const sx = 1.95;
  const sy = 3.15;
  const cell = 12.4;
  const x0 = 9.6;
  const rows = [10.2, 34.4];
  let d = '';
  for (let i = 0; i < h.length; i++) d += digit(h[i]!, x0 + (i % 4) * cell, rows[i >> 2]!, sx, sy);
  return d;
}

/** The stone's edge, chipped, and the specks where the ink did not take (components/layout/InkDefs' filter). */
const STONE_FILTER = `<filter id="s" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="3" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="2" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -11 7.7" result="speck"/><feComposite in="d" in2="speck" operator="in"/></filter>`;

const stone = (cut: string, size: number, fill: string, filter: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}"><defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/>${cut}</mask>${filter ? STONE_FILTER : ''}</defs><g${filter ? ' filter="url(#s)"' : ''}><path d="${SEAL_STONE}" fill="${fill}" mask="url(#m)"/></g></svg>`;

/** His seal as a picture of its own (an <svg> document), for a renderer outside the page: the cards, the slides.
 *  `filter`: the stone's chipped edge and specks (a renderer that reads SVG filters). */
export const xuSealSvg = (size = 256, filter = true, fill = '#b1362b') =>
  stone(`<path d="${SEAL_GLYPH}" fill="#000"/>`, size, fill, filter);

/** A commit's seal as a picture of its own. */
export const commitSealSvg = (sha: string, size = 256, filter = true, fill = '#b1362b') =>
  stone(
    `<path d="${hashCut(sha)}" fill="none" stroke="#000" stroke-width="2.35" stroke-linecap="square"/>`,
    size,
    fill,
    filter,
  );
