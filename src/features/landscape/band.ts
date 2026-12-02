/**
 * THE BAND: how the painting meets the page.
 *
 * At a page's top the painting is a band across the top of the window, and the page begins under it on the paper.
 * As the page is read it sinks into the paper and lies behind the page as its background, unrolling west with the
 * page's scroll (styles/band.css: it grows a little there, on the compositor; the stage itself is never repainted
 * for it).
 *
 * Shared by the engine, the page's styles (the root layout sets these as custom properties) and the tools that cut
 * the band's stills. `zoom` dates from when the band stood back as the page was read: the stage is still painted
 * 1 / zoom of the window wide (the engine, the stills and the tests are cut to that), though the page now only ever
 * shows it at full size or a little over. Painting it one window wide would be lighter; that needs the stills cut
 * again.
 */
export const BAND = {
  /** The settled band's size against the hero's, at 1200 px and up (the stage and its stills). */
  zoom: 0.64,
  /** The strip's box at the page's top, the engine's anchor: its height over the window's width (600 px at 1440)... */
  ratio: 600 / 1440,
  /** ...and its most, of the small viewport's height. */
  maxVh: 0.62,
  /** THE UNROLL: a page's travel is this share of the way from its hero to the next place's (engine/index.ts UNROLL)... */
  share: 0.6,
  /** ...and Contact's, with no next place: this much open water (stretches). */
  reach: 0.35,
  /** The window at which the stills are cut (CSS px): the wide class's stage, one stretch across. */
  ref: [1440, 900] as const,
} as const;
