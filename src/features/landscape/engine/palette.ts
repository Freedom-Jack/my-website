// palette.ts — the painting's pigments and how strongly each scene takes them.
// DOM-free. Engine-only: these colours never become CSS tokens, text or UI colours.
//
// Two registers, as in the paintings themselves:
//   mountains  misted blue-green ("A Thousand Li of Rivers and Mountains", 1113): azurite toward the crests,
//              malachite on the lower slopes, graded by height above each plane's foot; far planes take the
//              misted values, near planes approach the deep ones; the mist always lies over the colour.
//   figures    light colour over ink (the Qingming scroll's manner): grey tile, timber brown on wood, pale
//              indigo clothes, white robes, willows in misted malachite. No red, yellow, gold or beige.
// Strength 0 is ink only (the ink painting, unchanged). Pans interpolate strength between scenes.

/**
 * Strength per scene (stretch 0..6: peak, valley, river, lake, shore, crossing, lone-peak), per palette.
 * `figures`: how much colour the figure layers take (figures.ts inks()).
 */
export const PALETTES = Object.freeze({
  // (one hand the whole scroll: every place takes the pigment at about the same strength, Home's mountain a little
  // more and the lone peak off the map a little less, so no place reads as a different painting)
  misted: Object.freeze({ scenes: Object.freeze([0.85, 0.80, 0.70, 0.78, 0.78, 0.78, 0.6]), figures: 1 }),
});

const DEFAULT_PALETTE = 'misted';
/** A palette's name: 'misted' (the site's, and the only one). */
export type PaletteName = keyof typeof PALETTES;

/** A palette name, or the default when it is not one. */
export function paletteName(p: unknown): PaletteName {
  return Object.prototype.hasOwnProperty.call(PALETTES, p as PropertyKey) ? (p as PaletteName) : DEFAULT_PALETTE;
}

/**
 * How each scene leans: which pigment leads (0 = azurite-led, 1 = malachite-led) and how much the water
 * takes indigo instead (the crossing). Index = stretch.
 */
const LEAN = Object.freeze([
  { mal: 0.42, water: 0 },     // peak (Home): azurite-led
  { mal: 0.5, water: 0 },      // valley (About): the mountain's own colour, a little greener by the bamboo
  { mal: 0.55, water: 0 },     // river (Work): blue-green hills
  { mal: 0.44, water: 0 },     // lake: azurite-led, as his mountain is
  { mal: 0.5, water: 0 },      // shore (Résumé): azurite-led like the rest, a breath of malachite on the terraces
  { mal: 0.3, water: 1 },      // crossing (Contact): indigo water
  { mal: 0.5, water: 0 },      // lone peak: a trace of colour
]);

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SEAM = 0.34;   // wide, so the colour shifts gradually along the scroll (never a band's edge at a seam)

/**
 * Pigment strength and lean at world x `u` (stretches), smoothly windowed across the seams, so a pan
 * between scenes blends their colour. `out` = [strength, malachite lean, water indigo].
 */
export function pigmentAt(u: number, palette: string = DEFAULT_PALETTE, out: number[] = [0, 0, 0]): number[] {
  const table = PALETTES[paletteName(palette)].scenes;
  const n = table.length;
  // (west of the scroll's first place and east of its last, the end place's own pigment runs on into the mist: a
  // view that opens before u 0, About's, would otherwise meet the colour at a cut edge)
  u = Math.min(n, Math.max(0, u));
  let s = 0, m = 0, w = 0, sum = 0;
  for (let k = Math.max(0, Math.floor(u) - 1); k <= Math.min(n - 1, Math.floor(u) + 1); k++) {
    const t = smooth(k - SEAM, k + SEAM, u) * (1 - smooth(k + 1 - SEAM, k + 1 + SEAM, u));
    if (t <= 0) continue;
    s += table[k] * t; m += LEAN[k].mal * t; w += LEAN[k].water * t; sum += t;
  }
  // (neighbouring windows sum to 1 inside the scroll; dividing keeps its two ends at full strength)
  out[0] = sum > 0 ? s / sum : 0;
  out[1] = sum > 0 ? m / sum : 0.5;
  out[2] = sum > 0 ? w / sum : 0;
  return out;
}
