/**
 * THE RIVER ON WORK: the scroll's one river, come down the page beside the open project. It is broad water in one
 * slow bend, and each project is moored on it by name. Pure: no DOM, the same numbers on the server and in the
 * browser.
 *
 * It is measured in shares of its own box: `y` down the page (0 its head, 1 its foot), `x` across (0 its west
 * edge, 1 its east). A position along it is counted as the scroll's law counts places
 * (features/navigation/scroll-law.ts): a whole number is a mooring, the first 0.
 */

/** Where the first and the last mooring lie down the river. */
export const HEAD = 0.14;
export const FOOT = 0.86;
/** A lone project is moored half-way; a pull past it is taken at this length a place. */
const ALONE = 0.24;
/** How far in from the west bank a name is moored. */
const BERTH = 0.06;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How far down the river (0 to 1) the position `at` lies, for `count` moorings. It runs on past either end, so a
 *  stroke pulled past the last mooring still has somewhere to be. */
export function down(at: number, count: number): number {
  if (!Number.isFinite(at)) return HEAD;
  if (count < 2) return 0.5 + at * ALONE;
  return HEAD + ((FOOT - HEAD) * at) / (count - 1);
}

/** The length of one place along the river, as a share of the river's box. */
export const reach = (count: number) => (count < 2 ? ALONE : (FOOT - HEAD) / (count - 1));

/** The middle of the water at `y`: it comes in from the east, bows west and goes out east again. */
export const middle = (y: number) => 0.6 - 0.17 * Math.sin(Math.PI * clamp(0.05 + 0.8 * y, 0, 1));

/** Half the water's breadth at `y`: broadest in the bend. */
export const half = (y: number) => 0.33 + 0.05 * Math.sin(Math.PI * clamp(y, 0, 1));

/** The banks: the bend, and the small give of a brush laid by hand. */
export const west = (y: number) => middle(y) - half(y) + 0.008 * Math.sin(9.2 * y + 1.1);
export const east = (y: number) => middle(y) + half(y) + 0.014 * Math.sin(6.4 * y + 0.5);

/** Where a name's first letter stands at `y`: on the water, along the west bank's own bend. */
export const berth = (y: number) => west(y) + BERTH;

/** The water is drawn in a box of this many units a side (it is stretched to the river's own box): whole
 *  numbers are fine enough under the wash's soft edge, and they keep the page's HTML small. A point is written
 *  "x,y": three bare numbers in a row can read as a phone number to the compliance check. */
export const BOX = 1000;
const n = (v: number) => String(Math.round(v * BOX));

/** A closed shape between two courses. */
function between(a: (y: number) => number, b: (y: number) => number, from: number, to: number, steps = 12): string {
  const ys = Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
  const side = (edge: (y: number) => number, list: number[]) => list.map((y) => `${n(edge(y))},${n(y)}`).join(' ');
  return `M${side(a, ys)} ${side(b, [...ys].reverse())}Z`;
}

/** One low stroke on the water, as the painting lays them: a loaded start and a thin tail, lying almost level. */
function ripple(x: number, y: number, length: number, weight: number): string {
  const belly = x + length * 0.28;
  return (
    `M${n(x)},${n(y)}Q${n(belly)},${n(y - weight)} ${n(x + length)},${n(y - weight * 0.2)}` +
    `Q${n(belly)},${n(y + weight)} ${n(x)},${n(y)}Z`
  );
}

/**
 * The water, as the painting lays it: one broad wash from bank to bank, a deeper one where the stream runs, the
 * light lying across it in a few pale reaches, and the long low strokes of the brush on its east side, clear of
 * the names. Paths in a BOX × BOX box.
 */
export function water(): { wash: string; deep: string; shore: string; lights: string[]; ripples: string } {
  const strokes: string[] = [];
  // (laid by rule, not by chance: the same water on the server and in the browser)
  for (let i = 0; i < 9; i++) {
    const y = 0.1 + 0.094 * i + 0.014 * Math.sin(i * 2.4);
    const span = half(y) * 2;
    const length = span * (0.085 + 0.035 * Math.cos(i * 2.9));
    const from = middle(y) + span * (0.2 + 0.1 * Math.sin(i * 1.7 + 0.4));
    strokes.push(ripple(Math.min(from, east(y) - length - 0.05), y, length, 0.003 + 0.0008 * Math.sin(i * 1.3)));
  }
  return {
    wash: between(west, east, -0.04, 1.04),
    deep: between(
      (y) => middle(y) - half(y) * 0.52,
      (y) => middle(y) + half(y) * 0.62,
      0.03,
      0.99,
    ),
    // (where the stream cuts under the outer bank of the bend the wash pools and dries darker)
    shore: between(
      (y) => west(y) - 0.004,
      (y) => west(y) + 0.02 + 0.018 * Math.sin(Math.PI * clamp(y, 0, 1)),
      0.1,
      0.92,
      10,
    ),
    lights: [0.29, 0.73].map((y, i) =>
      between(
        (v) => middle(v) - half(v) * (0.05 + 0.4 * i) + 0.5 * Math.abs(v - y),
        (v) => east(v) + 0.03,
        y - 0.035,
        y + 0.035,
        4,
      ),
    ),
    ripples: strokes.join(''),
  };
}
