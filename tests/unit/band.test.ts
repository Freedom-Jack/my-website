import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from '../../public/scenes/band/manifest.json';
import { BAND } from '@/features/landscape/band';
import { bandGeometry } from '@/features/landscape/band-geometry';
import { framingAt, HERO } from '@/features/landscape/engine/compose';
import { NEXT_PLACE, PLACES, SCROLL_MAP, type PageId } from '@/features/landscape/places';

/**
 * THE BAND, where three things must say the same: the engine (which frames and moves the live stage), the page's
 * styles (which move the still and what is inscribed in the painting) and the stills cut ahead (public/scenes/band).
 * If they drift apart the title slides off its place, the still jumps when the engine takes over, or a page has no
 * painting at all on a phone.
 */
const PAGES = Object.keys(PLACES) as PageId[];
const [W, H] = [BAND.ref[0], BAND.ref[0] * BAND.ratio];
const r4 = (v: number) => Math.round(v * 10000) / 10000;

/** The engine's own hero framing for a page, on the wide class's stage (a page seated by its own u, About, by it). */
const hero = (page: PageId, inside = PLACES[page].inside !== undefined && PLACES[page].inside !== false) => {
  const u = PLACES[page].inside;
  return framingAt(PLACES[page].stretch, 'wide', {
    width: W,
    height: H,
    inside,
    ...(inside && typeof u === 'number' ? { insideU: u } : {}),
  });
};

describe('band geometry (features/landscape/band-geometry) follows the engine’s framing', () => {
  for (const page of PAGES) {
    it(`${page}: its left edge, how close it stands, the way on and its travel`, () => {
      const g = bandGeometry(page);
      const f = hero(page);
      expect(g.left).toBe(r4(f.worldLeft));
      // one stretch of the scroll is the window's width at a place's own hero; a deep page stands closer
      expect(g.inside).toBe(r4(f.scale / W));
      const next = NEXT_PLACE[page];
      if (next) {
        // the way on is to the next place's own hero (never to a deep page's closer view), and it lies east
        const to = hero(next.page, false).worldLeft;
        expect(g.next).toBe(r4(to - f.worldLeft));
        expect(g.next).toBeGreaterThan(0);
        // THE UNROLL: the page's end stands this share of the way there
        expect(g.travel).toBe(r4(BAND.share * (to - f.worldLeft)));
      } else {
        // Contact and the 404: no place follows; the open water runs on by the reach
        expect(g.next).toBe(0);
        expect(g.travel).toBe(BAND.reach);
      }
    });
  }
  it('a case and a note stand 1.15 closer than their places; every other page at its place’s own distance', () => {
    expect(HERO.inside).toBe(1.15);
    expect(PAGES.filter((p) => bandGeometry(p).inside !== 1)).toEqual(['case', 'article']);
    expect(bandGeometry('case').inside).toBe(1.15);
    expect(bandGeometry('article').inside).toBe(1.15);
    // closer, and further along the place: east of the place's own hero, on the same stretch
    for (const [deep, place] of [
      ['case', 'work'],
      ['article', 'writing'],
    ] as const) {
      expect(bandGeometry(deep).left).toBeGreaterThan(bandGeometry(place).left);
      expect(bandGeometry(deep).left).toBeLessThan(PLACES[place].stretch + 1);
    }
  });
  it('runs downstream: each page’s band starts west of the next place’s', () => {
    const lefts = (['home', 'work', 'writing', 'resume', 'contact', 'not-found'] as const).map(
      (p) => bandGeometry(p).left,
    );
    expect([...lefts].sort((a, b) => a - b)).toEqual(lefts);
    // no page's travel carries it past the next place's hero
    for (const page of PAGES)
      if (NEXT_PLACE[page]) expect(bandGeometry(page).travel).toBeLessThan(bandGeometry(page).next);
  });
});

describe('the band’s numbers: the styles (styles/tokens.css) and the engine (band.ts) agree', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  /** The custom properties of the first :root block: 1200 px and up (the narrower classes override them below). */
  const wide = css.slice(0, css.indexOf('@media'));
  const token = (block: string, name: string) => block.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim();

  it('--band-zoom at 1200 px and up is BAND.zoom, which the engine paints the stage for', () => {
    expect(token(wide, '--band-zoom')).toBeDefined();
    expect(Number(token(wide, '--band-zoom'))).toBe(BAND.zoom);
  });
  it('the strip’s box (the engine’s anchor) is BAND.ratio of the width, to BAND.maxVh of the height', () => {
    const m = token(wide, '--band-target')?.match(/^min\(([\d.]+)vw, ([\d.]+)svh\)$/);
    expect(m, `--band-target: ${token(wide, '--band-target')}`).toBeTruthy();
    expect(Number(m![1])).toBeCloseTo(BAND.ratio * 100, 2);
    expect(Number(m![2]) / 100).toBe(BAND.maxVh);
  });
  it('the waterline stands where the engine’s hero rule puts it (HERO.at)', () => {
    expect(Number(token(wide, '--band-water'))).toBe(HERO.at);
  });
  it('the narrower classes settle to their own size, never larger than they open', () => {
    const blocks = css.split('@media').slice(1);
    const zooms = blocks.map((b) => Number(token(b, '--band-zoom'))).filter(Number.isFinite);
    expect(zooms.length).toBe(2); // tablets, phones
    for (const z of zooms) {
      expect(z).toBeGreaterThan(0.4);
      expect(z).toBeLessThan(1);
    }
  });
});

interface Part {
  files: string[];
  x: number;
  w: number;
  size: [number, number];
  bytes: number[];
}
interface Still {
  water: number;
  h: number;
  travel: number;
  inside: number;
  wide: { a: Part; b: Part };
  phone: { a: Part; b: Part };
  tabletX: number;
}
interface Transit {
  file: string;
  size: [number, number];
  from: number;
  to: number;
  places: Record<string, number>;
  pages: Record<string, { left: number; inside: number; travel: number }>;
}
const M = manifest as unknown as { stills: Record<string, Still>; transit: Transit };
const DIR = 'public/scenes/band';

describe('the band’s stills (public/scenes/band/manifest.json)', () => {
  it('holds a still for every page kind, and for nothing else', () => {
    expect(Object.keys(M.stills).sort()).toEqual([...PAGES].sort());
  });
  for (const page of PAGES) {
    it(`${page}: its four parts are on disk, in the sizes the manifest gives`, () => {
      const s = M.stills[page]!;
      // a laptop's parts at 1x and 2x, a phone's at one density
      expect(s.wide.a.files).toEqual([`${page}-wide-a@1x.webp`, `${page}-wide-a@2x.webp`]);
      expect(s.wide.b.files).toEqual([`${page}-wide-b@1x.webp`, `${page}-wide-b@2x.webp`]);
      expect(s.phone.a.files).toEqual([`${page}-phone-a.webp`]);
      expect(s.phone.b.files).toEqual([`${page}-phone-b.webp`]);
      for (const part of [s.wide.a, s.wide.b, s.phone.a, s.phone.b]) {
        expect(part.w).toBeGreaterThan(0);
        expect(part.size[0]).toBeGreaterThan(0);
        expect(part.size[1]).toBeGreaterThan(0);
        part.files.forEach((f, i) => {
          const file = path.join(DIR, f);
          expect(existsSync(file), file).toBe(true);
          expect(statSync(file).size, file).toBe(part.bytes[i]);
        });
      }
      // the first part is the first screen's painting: it starts at the hero's left edge and fills the window
      expect(s.wide.a.x).toBe(0);
      expect(s.wide.a.w).toBeGreaterThanOrEqual(1);
      // The two cuts overlap and include the full overscan recorded in the manifest.
      expect(s.wide.b.x).toBeLessThanOrEqual(s.wide.a.x + s.wide.a.w);
      expect(s.phone.b.x).toBeLessThanOrEqual(s.phone.a.x + s.phone.a.w);
      // The isolated 404 ends at the edge of its own view.
      expect(s.wide.b.x + s.wide.b.w).toBeGreaterThanOrEqual(
        1 / BAND.zoom + (page === 'not-found' ? 0 : s.travel) - 0.01,
      );
    });
    it(`${page}: the still has sky enough for the tallest band of every class`, () => {
      // Every aspect ratio and zoom level uses the same bounds, even when
      // a media query asks for more height than its particular cut contains.
      const css = readFileSync('src/styles/tokens.css', 'utf8').replace(/\/\*[^]*?\*\//g, '');
      const read = (key: string) => css.match(new RegExp(`--band-${key}:\\s*([^;]+);`))?.[1]?.trim();
      const cut = M.stills[page]!;
      expect(Number(read('above'))).toBeGreaterThan(0);
      expect(Number(read('below'))).toBeGreaterThan(0);
      expect(Number(read('above'))).toBeLessThanOrEqual(cut.water);
      expect(Number(read('below'))).toBeLessThanOrEqual(cut.h - cut.water);
      expect(read('h')?.replace(/\s/g, '')).toBe(
        'min(var(--band-target),var(--band-scale)*var(--band-above)/var(--band-water),var(--band-scale)*var(--band-below)/(1+var(--band-extra)-var(--band-water)))',
      );
      expect(read('sea')).toBe('calc(var(--band-h) * var(--band-extra))');
      for (const name of ['h', 'above', 'below', 'sea']) {
        expect(css.match(new RegExp(`--band-${name}:`, 'g'))).toHaveLength(1);
      }
      for (const value of css.matchAll(/--band-water:\s*([\d.]+);/g)) {
        expect(Number(value[1])).toBeGreaterThan(0);
        expect(Number(value[1])).toBeLessThan(1);
      }
    });
    it(`${page}: the cut retains its original overscan for the transit strip`, () => {
      // The manifest records the original reach, even though reading now holds its opening pose.
      const g = bandGeometry(page);
      expect(M.stills[page]!.inside).toBe(g.inside);
      expect(M.stills[page]!.travel).toBe(r4(g.travel * g.inside));
    });
  }
});

describe('the whole scroll as one strip (transit.webp: the flight between two pages)', () => {
  const T = M.transit;
  it('is on disk', () => {
    expect(T.file).toBe('transit.webp');
    expect(statSync(path.join(DIR, T.file)).size).toBeGreaterThan(1000);
    expect(T.size[0]).toBeGreaterThan(T.size[1]);
  });
  it('names all six places, in the painting’s order, each inside the strip', () => {
    expect(Object.keys(T.places)).toEqual(SCROLL_MAP.map((p) => p.still));
    const at = SCROLL_MAP.map((p) => T.places[p.still]!);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const x of at) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(1);
    }
    // each place's name stands over its own stretch of the scroll
    SCROLL_MAP.forEach((p, i) => {
      const u = T.from + at[i]! * (T.to - T.from);
      expect(Math.floor(u), p.label).toBe(p.stretch);
    });
  });
  it('seats every page where its band stands (the flight starts and ends on the page’s own still)', () => {
    expect(Object.keys(T.pages).sort()).toEqual([...PAGES].sort());
    for (const page of PAGES) {
      const g = bandGeometry(page);
      expect(T.pages[page]!.left, page).toBe(g.left);
      expect(T.pages[page]!.inside, page).toBe(g.inside);
      // every seat lies on the strip
      expect(g.left).toBeGreaterThanOrEqual(T.from);
      expect(g.left).toBeLessThan(T.to);
    }
  });
  it('gives every page on the map the travel its band has', () => {
    for (const page of PAGES.filter((p) => p !== 'not-found'))
      expect(T.pages[page]!.travel, page).toBe(bandGeometry(page).travel);
  });
  it('gives the 404 the travel its band has', () => {
    expect(T.pages['not-found']!.travel).toBe(bandGeometry('not-found').travel);
  });
});
