import { expect, test, type Page, type Request, type Route, type Worker } from '@playwright/test';
import { PLACES, SCROLL_MAP } from '../../src/features/landscape/places';
import type { LandscapeHandle } from '../../src/features/landscape/types';
import type { mountWash } from '../../src/features/landscape/wash';
import {
  fontsReady,
  homeWritten,
  isSoftware,
  PHONE,
  renderer,
  ROUTES,
  scrollTo,
  settle,
  SMALL_PHONE,
  software,
  TABLET,
  watch as watchErrors,
} from './support/pages';

/**
 * THE BAND (styles/band.css, components/layout/Band): the painting.
 *   - at a page's top it is a band across the top of the window, with that page's still loaded (every device, before
 *     and without any script); the page begins at its foot, its title in the mist there (on a laptop lifted into the
 *     painting's foot, at the lower bank of mist; narrower, at the foot of the painting);
 *   - as the page is read it sinks into the paper and lies behind the page as its background. The mountain
 *     grows from the top centre. No place travels along the scroll under the words;
 *   - under reduced motion, or with "Pause motion", it is a band at the page's top that leaves with the page,
 *     and nothing moves;
 *   - the engine is for wide screens with a hardware GPU only: a phone, a tablet, a quiet page, a page on Save-Data
 *     and a laptop without a GPU fetch none of it (no shaders or drawing worker). Only an eligible laptop
 *     may start the disposable hardware probe, which must exit before the painting starts;
 *   - without JavaScript every page still shows its still and all its words.
 * CI has no GPU: there the probe keeps every page on its still, and the tests about the live engine skip.
 */

/** The band as it stands now: its box, its own scale, the paper over it, the horizontal offset of its still, what
 *  its still shows. */
const bandNow = (page: Page) =>
  page.evaluate(() => {
    const band = document.querySelector<HTMLElement>('.band')!;
    const r = band.getBoundingClientRect();
    const still = document.querySelector<HTMLElement>('.band__still:not(.is-waiting)');
    const img = still?.querySelector('img') ?? null;
    const m = (el: Element | null) => (el ? new DOMMatrixReadOnly(getComputedStyle(el).transform) : null);
    const veil = document.querySelector<HTMLElement>('.band-veil');
    return {
      veil: veil && getComputedStyle(veil).display !== 'none' ? Number(getComputedStyle(veil).opacity) : 0,
      top: r.top,
      east: still?.querySelector('picture:last-of-type img')?.getBoundingClientRect().right ?? 0,
      headerPaper: Number(getComputedStyle(document.querySelector('.site-header')!, '::before').opacity),
      left: r.left,
      width: r.width,
      height: r.height,
      scale: m(band)!.a,
      west: m(still)?.e ?? 0,
      page: still?.dataset.page ?? null,
      src: img?.currentSrc ?? '',
      loaded: !!img && img.complete && img.naturalWidth > 0,
      shown: !!img && img.getBoundingClientRect().right > 0 && img.getBoundingClientRect().left < innerWidth,
      moving: [band, still].flatMap((el) => el?.getAnimations() ?? []).length,
      window: [innerWidth, innerHeight],
    };
  });

type PaintingWindow = Window & {
  __ink?: LandscapeHandle;
  __inkWash?: ReturnType<typeof mountWash>;
  __inkLive?: boolean;
};

const probeUrl = /\/ink-probe\.[a-f0-9]+\.js(?:\?|$)/;

/** Follow requests, including preloads. Failure to read a script cannot prove it held no painting. */
async function scripts(page: Page) {
  // Chromium can discard the response when the short-lived worker exits. Inspect those exact
  // bytes before passing them on unmodified, without a second request.
  const probes = new Map<string, string>();
  const keep = async (route: Route) => {
    const response = await route.fetch();
    probes.set(route.request().url(), await response.text());
    await route.fulfill({ response });
  };
  await page.route(probeUrl, keep);

  const requests: Request[] = [];
  const workers: string[] = [];
  const collect = (r: Request) => {
    if (r.resourceType() === 'script' || /\.m?js$/.test(new URL(r.url()).pathname)) requests.push(r);
  };
  const worker = (w: Worker) => workers.push(w.url());
  page.on('request', collect);
  page.on('worker', worker);
  return {
    workers,
    async stop() {
      await page.unroute(probeUrl, keep);
      page.off('request', collect);
      page.off('worker', worker);
    },
    /** Distinct uniforms in the two fragment shaders. The live tests require a match for the selected painter. */
    async painting() {
      expect(requests.length, 'the page’s own scripts were seen').toBeGreaterThan(0);
      const plates: string[] = [];
      const wash: string[] = [];
      for (const request of requests) {
        const response = await request.response();
        if (!response?.ok()) throw new Error('No script response for ' + request.url());
        const body = probes.get(request.url()) ?? (await response.text());
        if (!body) throw new Error('Empty script at ' + request.url());
        if (/\buWin0\b/.test(body)) plates.push(request.url());
        if (/\bglint,\s*hearth,\s*fall\b/.test(body)) wash.push(request.url());
      }
      return { plates, wash };
    },
  };
}

/** Only an eligible browser with worker canvas support runs the small hardware check. Check
 * both its lifetime and the complete list of other workers, including workers which already exited. */
async function drawingWorkers(page: Page, watch: Awaited<ReturnType<typeof scripts>>, eligible: boolean) {
  const isProbe = (url: string) => probeUrl.test(url);
  const expected =
    eligible && (await page.evaluate(() => typeof OffscreenCanvas === 'function' && typeof Worker === 'function'));
  expect(watch.workers.filter(isProbe), 'one hardware check per eligible document').toHaveLength(expected ? 1 : 0);
  await expect.poll(() => page.workers().filter((w) => isProbe(w.url())).length).toBe(0);
  return watch.workers.filter((url) => !isProbe(url));
}

/** The still stands for `reason` (the probe's QA mark names it), and nothing of the engine has been fetched. */
async function expectNoEngine(page: Page, watch: Awaited<ReturnType<typeof scripts>>, reason: string) {
  await expect(page.locator('html')).toHaveAttribute('data-live', 'still', { timeout: 15_000 });
  await expect(page.locator('.band canvas.wash')).toHaveCount(0);
  expect(await page.evaluate(() => '__ink' in window || '__inkWash' in window)).toBe(false);
  const marks = await page.evaluate(() => performance.getEntriesByType('mark').map((m) => m.name));
  expect(marks.filter((m) => m.startsWith('ink:still:'))).toEqual([`ink:still:${reason}`]);
  expect(await watch.painting(), 'scripts holding either painter').toEqual({ plates: [], wash: [] });
  expect(
    await drawingWorkers(page, watch, reason === 'gpu' || reason === 'cadence'),
    'drawing workers started',
  ).toEqual([]);
  const b = await bandNow(page);
  expect(b.loaded, 'the still is the painting').toBe(true);
}

for (const size of [
  { name: 'a laptop', use: { viewport: { width: 1440, height: 900 } }, part: 'wide-a' },
  { name: 'a phone', use: PHONE, part: 'phone-a' },
] as const) {
  test.describe(size.name, () => {
    test.use(size.use);

    test('every page opens with the band on screen and its own still loaded', async ({ page }) => {
      for (const r of ROUTES) {
        await page.goto(r.path);
        await settle(page);
        const b = await bandNow(page);
        expect(b.top, r.id).toBe(0);
        expect(b.left, r.id).toBe(0);
        // The wide opening gives the mountains most of the first screen. Deep links use the shorter band.
        expect(b.scale, r.id).toBe(1);
        expect(b.width, r.id).toBeGreaterThanOrEqual(b.window[0]);
        // (the six places share one height of painting, Home with them: tests/e2e/opening.spec.ts holds them to
        // the pixel; this is the band's share of the window)
        const chapter = SCROLL_MAP.some((entry) => entry.still === r.page);
        const fraction = b.height / b.window[1];
        const wide = size.part === 'wide-a';
        const [low, high] = chapter && wide ? [0.74, 0.88] : [0.4, 0.75];
        expect(fraction, r.id).toBeGreaterThan(low);
        expect(fraction, r.id).toBeLessThan(high);
        expect(b.page, r.id).toBe(r.page);
        expect(b.src, r.id).toContain(`/scenes/band/${r.page}-${size.part}`);
        expect(b.loaded, `${r.id}: the still has loaded`).toBe(true);
        expect(b.shown, `${r.id}: the still is in the window`).toBe(true);
      }
    });

    test('read one screen down, the painting has sunk into the paper: its own view stays behind the words', async ({
      page,
    }) => {
      for (const r of ROUTES.filter((x) => x.id !== '404')) {
        await page.goto(r.path);
        await settle(page);
        if (r.id === 'case')
          await page
            .locator('main details')
            .first()
            .evaluate((d) => d.setAttribute('open', ''));
        const top = await bandNow(page);
        // (at the top it is the painting itself: nothing over it)
        expect(top.veil, r.id).toBe(0);
        // A short sheet can finish before the title reaches the header.
        const run = await page.evaluate(() => {
          const anchor = document.querySelector('.band-anchor')!;
          const ruler = document.createElement('div');
          ruler.style.cssText = 'position:absolute;height:var(--band-run)';
          anchor.append(ruler);
          const distance = ruler.offsetHeight;
          ruler.remove();
          return Math.min(distance, document.documentElement.scrollHeight - innerHeight);
        });
        await scrollTo(page, run / 2);
        const halfway = await bandNow(page);
        expect(halfway.scale, r.id).toBeCloseTo(1.08, 2);
        expect(halfway.veil, r.id).toBeCloseTo(0.276, 1);
        await scrollTo(page, top.window[1]);
        const read = await bandNow(page);
        // Keep the centre of the sky steady while both edges expand.
        expect(read.top, r.id).toBeCloseTo(0, 1);
        expect(read.left, r.id).toBeCloseTo(-0.08 * top.window[0], 1);
        expect(read.scale, r.id).toBeCloseTo(1.16, 3);
        expect(read.height, r.id).toBeCloseTo(top.height * read.scale, 1);
        expect(read.east, r.id).toBeGreaterThanOrEqual(read.window[0]);
        expect(read.left + read.width, r.id).toBeGreaterThanOrEqual(read.window[0]);
        // Keep the painting under the text. The professional pages protect small marks in the
        // figures and dates with a lighter wash. Check their exact levels in both viewports.
        if (r.id === 'work' || r.id === 'resume') {
          expect(read.veil, r.id).toBeCloseTo(size.part === 'phone-a' ? 0.977 : 0.942, 3);
        } else {
          expect(read.veil, r.id).toBeGreaterThan(0.7);
          expect(read.veil, r.id).toBeLessThan(0.95);
        }
        expect(read.west, r.id).toBeCloseTo(top.west, 3);
        // the words lie over it: where a line of the page stands inside the painting's box, what is at that point
        // is the page, never the painting (read on a little where a picture, not a line, fills the window's top)
        const wordsOver = () =>
          page.evaluate(() => {
            const band = document.querySelector('.band')!.getBoundingClientRect();
            // (a figure's own words count: on a phone About's marks and what is said of them come before its
            // few sentences, which a short page never brings up over the painting)
            for (const el of document.querySelectorAll<HTMLElement>(
              'main :is(p, li, h2, h3, dt, dd, td, legend, figcaption)',
            )) {
              if (el.closest('.inscription') || !el.innerText.trim() || !el.checkVisibility()) continue;
              const b = el.getBoundingClientRect();
              const y = Math.max(b.top + 3, 90);
              if (y > Math.min(b.bottom, band.bottom * 0.8) || b.width < 8) continue;
              const hit = document.elementFromPoint(Math.max(1, b.left + Math.min(12, b.width / 2)), y);
              return { text: el.innerText.trim().slice(0, 40), inPage: !!hit?.closest('main') };
            }
            return null;
          });
        let over = await wordsOver();
        for (let on = 1; !over && on <= 8; on++) {
          await scrollTo(page, top.window[1] + on * 140);
          over = await wordsOver();
        }
        expect(over, `${r.id}: no words stood over the painting`).not.toBeNull();
        expect(over!.inPage, `${r.id}: "${over!.text}" is on the page`).toBe(true);
        // back at the top it is the band again
        await scrollTo(page, 0);
        const back = await bandNow(page);
        expect(back.scale, r.id).toBeCloseTo(1, 3);
        expect(back.veil, r.id).toBe(0);
      }
    });

    for (const quiet of ['reduced motion', 'Pause motion'] as const) {
      test(`${quiet}: the painting is a band at the page’s top, and leaves with it`, async ({ page }) => {
        if (quiet === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
        else await page.addInitScript(() => localStorage.setItem('ink:still', '1'));
        for (const r of ROUTES.filter((x) => ['home', 'case'].includes(x.id))) {
          await page.goto(r.path);
          await settle(page);
          if (r.id === 'home') {
            // The folded Home can be much shorter than a screen of extra reading.
            const initial = await bandNow(page);
            const span = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
            await scrollTo(page, initial.window[1]);
            const folded = await bandNow(page);
            expect(folded.top).toBeCloseTo(-Math.min(span, initial.window[1]), 0);
            expect(folded.moving).toBe(0);
            expect(folded.veil).toBe(0);
            await scrollTo(page, 0);
          }
          // Open the list itself. The first disclosure on Home is a single cover,
          // which replaces the folded artwork without adding a screen of reading.
          const reading = page.locator(r.id === 'home' ? '#game-titles' : 'main details').first();
          await reading.evaluate((el: HTMLDetailsElement) => {
            el.open = true;
          });
          await expect(reading).toHaveJSProperty('open', true);
          const top = await bandNow(page);
          expect(top.scale, r.id).toBeCloseTo(1, 3);
          expect(top.loaded, r.id).toBe(true);
          expect(top.moving, `${r.id}: animations on the band`).toBe(0);
          expect(top.veil, r.id).toBe(0);
          // (the stage's overhang does not widen the page: a phone would shrink the page to fit it)
          expect(top.window[0], r.id).toBe(size.use.viewport.width);
          await scrollTo(page, top.window[1]);
          // (the same band, the same still at the same place in it: gone up with the page, nothing over the page)
          const read = await bandNow(page);
          const gone = await page.evaluate(() => scrollY);
          expect(gone, r.id).toBeGreaterThan(top.window[1] / 2);
          expect(read.top, r.id).toBeCloseTo(-gone, 0);
          expect({ ...read, top: 0, shown: true }, r.id).toEqual({ ...top, top: 0, shown: true });
        }
      });
    }
  });
}

for (const viewport of [
  { width: 1512, height: 777 },
  { width: 1440, height: 900 },
]) {
  test(`a folded Home at ${viewport.width} × ${viewport.height} draws closer through the first wheel, paper and return`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await settle(page);
    const titles = page.locator('#game-titles');
    await expect(titles).toHaveJSProperty('open', false);
    const first = await bandNow(page);
    expect(first.veil).toBe(0);
    expect(first.headerPaper).toBe(0);
    const nav = await page
      .locator('.site-nav a')
      .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().x));
    expect(nav[0]).toBeLessThan(viewport.width * 0.2);
    expect(nav[1]).toBeGreaterThan(viewport.width * 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThanOrEqual(
      Math.floor(viewport.height * 0.76),
    );
    let last = 0;
    for (const [fraction, low, high, scale] of [
      [0.12, 0.03, 0.06, 1.025],
      [0.38, 0.25, 0.31, 1.08],
      [0.76, 0.86, 0.88, 1.16],
      [0.38, 0.25, 0.31, 1.08],
      [0, 0, 0.001, 1],
    ]) {
      const y = Math.round(viewport.height * fraction);
      await page.mouse.wheel(0, y - last);
      last = y;
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
      await page.evaluate(
        () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      );
      const current = await bandNow(page);
      expect(current.veil).toBeGreaterThanOrEqual(low);
      expect(current.veil).toBeLessThanOrEqual(high);
      expect(current.headerPaper).toBe(fraction === 0.76 ? 1 : 0);
      expect(Math.abs(current.scale - scale)).toBeLessThan(0.004);
      expect(current.west).toBeCloseTo(first.west, 3);
      expect(current.left).toBeCloseTo((viewport.width * (1 - current.scale)) / 2, 1);
      expect(current.east).toBeGreaterThanOrEqual(viewport.width);
      expect(current.shown).toBeTruthy();
      await expect(titles).toHaveJSProperty('open', false);
    }
  });
}

/** Where the page's opening stands in the first window: its title (on Home the piece written under the painting,
 *  which holds the place a title has on the other pages: tests/e2e/written.spec.ts), the block that holds it, what
 *  is inscribed (Home's brush script in the sky, where it is kept), the header's foot and the painting's (the
 *  band's box at the page's top). */
const openingNow = (page: Page) =>
  page.evaluate(() => {
    const box = (e: Element) => {
      const b = e.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, left: b.left, right: b.right };
    };
    const title = document.querySelector('main .written') ?? document.querySelector('main h1')!;
    const art = document.querySelector('main .inscription__art');
    const head = title.closest('header, section') ?? title;
    return {
      title: box(title),
      head: box(head),
      art: art ? box(art) : null,
      bar: document.querySelector('.site-header')!.getBoundingClientRect().bottom,
      band: document.querySelector('.band-anchor')!.getBoundingClientRect().bottom,
      win: [innerWidth, innerHeight] as const,
    };
  });

// (a test a window: each reads nine pages, and the title's place is the stylesheet's alone, so the fonts are all it
// waits for)
for (const use of [
  { width: 1512, height: 777 }, // (Jack's own window)
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1728, height: 880 },
  { width: 1024, height: 768 },
]) {
  test(`a laptop’s first window, ${use.width} × ${use.height}: the page’s opening stands in the mist at the painting’s foot`, async ({
    page,
  }) => {
    await page.setViewportSize(use);
    for (const r of ROUTES) {
      await page.goto(r.path);
      await fontsReady(page);
      const at = await openingNow(page);
      if (r.id === 'home') {
        // Home's writing: its heads stand up in the mist, in the last third of the painting's own box, and the
        // piece is whole in the first window
        expect(at.title.top, 'home: the writing’s top').toBeLessThan(at.band);
        expect(at.title.top, 'home: the writing’s top').toBeGreaterThan(at.band * 0.7);
        expect(at.title.bottom, 'home: the writing’s foot').toBeLessThan(at.win[1]);
        expect(at.bar, r.id).toBeLessThanOrEqual(52);
        continue;
      }
      // the title begins inside the painting's own box, in the last of it, where the mist has gathered: lifted into
      // the painting's foot, not set under it
      expect(at.title.top, `${r.id}: the title’s top`).toBeLessThan(at.band);
      expect(at.title.top, `${r.id}: the title’s top`).toBeGreaterThan(at.band * 0.78);
      // (the six places open on one line, Home with them: tests/e2e/opening.spec.ts)
      const chapter = SCROLL_MAP.some((entry) => entry.still === r.page);
      const [low, high] = chapter ? [0.59, 0.78] : [0.4, 0.6];
      expect(at.title.top / at.win[1], r.id).toBeGreaterThan(low);
      expect(at.title.top / at.win[1], r.id).toBeLessThan(high);
      expect(at.head.bottom / at.win[1], r.id).toBeLessThan(chapter ? 0.94 : 0.9);
      expect(at.bar, r.id).toBeLessThanOrEqual(52);
    }
  });
}

for (const use of [TABLET.viewport, PHONE.viewport, SMALL_PHONE.viewport, { width: 320, height: 568 }]) {
  test(`narrower, and on a phone, ${use.width} × ${use.height}: the page’s title stands right under the painting`, async ({
    page,
  }) => {
    await page.setViewportSize(use);
    for (const r of ROUTES) {
      await page.goto(r.path);
      await fontsReady(page);
      const at = await openingNow(page);
      if (r.id === 'home') {
        // (Home's writing right under the painting, its heads up in the painting's mist, whole in the first window)
        expect(at.title.top, 'home: the writing’s top').toBeGreaterThanOrEqual(at.band - 64);
        expect(at.title.top, 'home: the writing’s top').toBeLessThan(at.band + 64);
        expect(at.title.bottom, 'home: the writing’s foot').toBeLessThan(at.win[1]);
        continue;
      }
      // (at the painting's foot, in its mist: a note's title stands under its kicker)
      expect(at.title.top, `${r.id}: the title’s top`).toBeGreaterThanOrEqual(at.band * 0.925);
      expect(at.title.top, `${r.id}: the title’s top`).toBeLessThan(at.band + 64);
      expect(at.title.top / at.win[1], `${r.id}: the title’s top`).toBeLessThan(0.62);
      expect(at.title.bottom / at.win[1], `${r.id}: the title’s foot`).toBeLessThan(0.9);
    }
  });
}

test('Home’s inscription ends above the writing under the painting, however short the window', async ({ page }) => {
  // (where the sky keeps its inscription, the title written under the painting: the brush script and its seal stand
  // in the sky, the writing's heads stand up into the painting's foot. In a short window the script is drawn smaller,
  // styles/band.css .inscription__art. Where the poem itself is written under the painting, the sky carries none.)
  await page.goto('/');
  if ((await homeWritten(page)) === 'poem') {
    await expect(page.locator('main .inscription')).toHaveCount(0);
    return;
  }
  for (const use of [
    { width: 1512, height: 777 },
    { width: 1512, height: 560 },
    { width: 1280, height: 600 },
    { width: 1024, height: 548 },
    { width: 1024, height: 530 },
    { width: 844, height: 390 },
    TABLET.viewport,
    PHONE.viewport,
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(use);
    await page.goto('/');
    await fontsReady(page);
    const at = await openingNow(page);
    const where = `at ${use.width} × ${use.height}`;
    expect(at.art, `${where}: the inscription`).not.toBeNull();
    expect(at.art!.top, `${where}: the inscription’s top`).toBeGreaterThanOrEqual(at.bar);
    expect(at.title.top - at.art!.bottom, `${where}: the room between the seal and the writing`).toBeGreaterThanOrEqual(
      8,
    );
    for (const fraction of [0.09, 0.12, 0.18, 0.24]) {
      await scrollTo(page, use.height * fraction);
      const here = await openingNow(page);
      const opacity = await page.locator('.inscription').evaluate((el) => Number(getComputedStyle(el).opacity));
      if (opacity < 0.06) continue;
      expect(here.art!.top, where).toBeGreaterThanOrEqual(here.bar);
      expect(here.art!.bottom, where).toBeLessThan(here.title.top);
    }
  }
});

test('the header’s row holds at every width: no place’s word stands on the seal or on his name', async ({ page }) => {
  // (every 12 px from the narrowest phone to a tablet, and the phones people carry: the row gives way by itself,
  // whatever the places are called; a place renamed with a longer word must not break it at a width nobody tried)
  const widths = new Set([320, 340, 360, 374, 375, 390, 393, 412, 428, 430, 480, 496, 640]);
  for (let w = 320; w <= 760; w += 12) widths.add(w);
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/work/');
  await settle(page);
  for (const width of [...widths].sort((a, b) => a - b)) {
    await page.setViewportSize({ width, height: 700 });
    const row = await page.evaluate(() => {
      const x = (e: Element) => e.getBoundingClientRect();
      const home = x(document.querySelector('.site-header__home')!);
      const seal = x(document.querySelector('.site-header__home .seal')!);
      const name = x(document.querySelector('.site-header__home .site-nav__word')!);
      const words = [...document.querySelectorAll('.site-nav__list a')].map(x);
      return {
        seal: [seal.left, seal.right] as const,
        name: name.width
          ? { left: name.left, whole: name.bottom <= home.bottom + 0.5 && name.right <= home.right }
          : null,
        words: words.map((w) => [w.left, w.right, w.height] as const),
        wide: document.documentElement.scrollWidth,
      };
    });
    expect(row.words.length, `${width} px`).toBe(6);
    expect(row.seal[0], `${width} px: the seal is inside the window`).toBeGreaterThanOrEqual(0);
    if (row.name) {
      expect(row.name.whole).toBe(true);
      expect(row.name.left).toBeGreaterThan(row.seal[1]);
    }
    if (width >= 374) expect(row.name).not.toBeNull();
    let edge = 0;
    for (const [left, right, height] of row.words) {
      expect(left, `${width} px: targets do not overlap`).toBeGreaterThanOrEqual(edge - 0.01);
      expect(height).toBeGreaterThanOrEqual(44);
      expect(right - left).toBeGreaterThanOrEqual(44);
      edge = right;
    }
    expect(edge, `${width} px: all six links fit`).toBeLessThanOrEqual(width);
    expect(row.wide).toBe(width);
  }
});

test('the header says which page this is: the current place’s word is heavier, a stroke under it', async ({ page }) => {
  for (const use of [PHONE.viewport, { width: 1440, height: 900 }]) {
    await page.setViewportSize(use);
    let stood: number[] | undefined;
    for (const r of ROUTES) {
      await page.goto(r.path);
      await settle(page);
      // (every link of the bar: is it marked, how heavy its word is, how much of its stroke is drawn)
      const marks = await page.locator('.site-header a').evaluateAll((as) =>
        as.map((a) => {
          const word = a.querySelector('.site-nav__word')!;
          const mark = getComputedStyle(getComputedStyle(word).display === 'none' ? a : word, '::after');
          return {
            href: a.getAttribute('href'),
            current: a.hasAttribute('aria-current'),
            weight: Number(getComputedStyle(a).fontWeight),
            stroke: mark.content !== 'none' && parseFloat(mark.height) >= 2 ? 1 : 0,
          };
        }),
      );
      const here = marks.filter((m) => m.current);
      expect(
        here.map((m) => m.href),
        r.id,
      ).toEqual(r.current === null ? [] : [r.current]);
      for (const m of here) {
        expect(m.stroke, `${r.id}: the stroke under ${m.href}`).toBeGreaterThan(0.99);
        if (m.href !== '/') expect(m.weight, `${r.id}: ${m.href}`).toBeGreaterThanOrEqual(600);
      }
      for (const m of marks.filter((x) => !x.current)) {
        expect(m.stroke, `${r.id}: no stroke under ${m.href}`).toBe(0);
        if (m.href !== '/') expect(m.weight, `${r.id}: ${m.href}`).toBeLessThan(600);
      }
      // (a word keeps the room of its heavier self: the bar's words stand where they stand on every page)
      const lefts = await page
        .locator('.site-nav__list a')
        .evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().left)));
      expect(lefts.length, r.id).toBe(6);
      stood ??= lefts;
      expect(lefts, `${r.id}: the bar's words have moved`).toEqual(stood);
    }
  }
});

test('a page stands alone: nothing to press in the painting, and no way on in its body', async ({ page }) => {
  for (const use of [PHONE.viewport, { width: 1440, height: 900 }]) {
    await page.setViewportSize(use);
    for (const path of ['/', '/work/', '/work/rag-assistant/']) {
      await page.goto(path);
      await settle(page);
      expect(await page.locator('.band a, .inscription a, .way-on, main .scrollmap').count(), path).toBe(0);
    }
  }
});

test('the signature only controls motion and the six destinations stay at the top', async ({ page }) => {
  await page.goto('/work/');
  await settle(page);
  await scrollTo(page, 1e6);
  await expect(page.locator('.tail a')).toHaveCount(0);
  await expect(page.locator('.site-header')).toBeInViewport();
  expect(await page.locator('.site-nav a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(
    SCROLL_MAP.map(({ href }) => href),
  );
  const toggle = page.locator('.tail button.still-toggle');
  await toggle.click();
  await expect(toggle).toHaveAccessibleName('Resume motion');
  await expect(page.locator('html')).toHaveClass(/is-still/);
  expect(await page.evaluate(() => localStorage.getItem('ink:still'))).toBe('1');
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/is-still/);
  await expect(toggle).toHaveAccessibleName('Resume motion');
  await toggle.click();
  await expect(toggle).toHaveAccessibleName('Pause motion');
  await expect(page.locator('html')).not.toHaveClass(/is-still/);
  await expect(page).toHaveURL(/\/work\/$/);
});

test.describe('no engine where it is not wanted', () => {
  for (const narrow of [
    { name: 'a phone', use: PHONE },
    { name: 'a tablet', use: TABLET },
  ] as const) {
    test.describe(narrow.name, () => {
      test.use(narrow.use);
      test('no page fetches a byte of the engine', async ({ page }) => {
        for (const r of ROUTES) {
          const watch = await scripts(page);
          await page.goto(r.path);
          await settle(page);
          // (read to the end and back, so everything a page fetches late has been asked for)
          await scrollTo(page, 1e6);
          await scrollTo(page, 0);
          await page.waitForLoadState('networkidle');
          await expectNoEngine(page, watch, 'narrow');
          await watch.stop();
        }
      });
    });
  }

  for (const quiet of ['reduced motion', 'Pause motion', 'Save-Data'] as const) {
    test(`a laptop, ${quiet}: the still stands and no engine byte is fetched`, async ({ page }) => {
      if (quiet === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
      else if (quiet === 'Pause motion') await page.addInitScript(() => localStorage.setItem('ink:still', '1'));
      else
        await page.addInitScript(() => {
          Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
        });
      const watch = await scripts(page);
      await page.goto('/');
      await page.waitForLoadState('load');
      // (long enough for the engine to have been asked for, had it been: the first paint, the idle moment's 1.5 s
      // ceiling and the probe's 1.5 s)
      await page.waitForTimeout(3500);
      await expectNoEngine(page, watch, quiet === 'Save-Data' ? 'save-data' : 'quiet');
    });
  }

  test('a laptop without a hardware GPU: the still stands, for the GPU', async ({ page }) => {
    // Exercise the actual software renderer in CI. Only simulate a refused context on a hardware machine.
    if (!(await isSoftware(page)))
      await page.addInitScript(() => {
        // Exercise the ordinary-canvas fallback without a worker-capable canvas.
        Object.defineProperty(window, 'OffscreenCanvas', { configurable: true, value: undefined });
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, opts?: unknown) {
          if (
            type === 'webgl2' &&
            (opts as { failIfMajorPerformanceCaveat?: boolean } | undefined)?.failIfMajorPerformanceCaveat
          )
            return null;
          return (get as (this: HTMLCanvasElement, t: string, o?: unknown) => RenderingContext | null).call(
            this,
            type,
            opts,
          );
        } as typeof get;
      });
    const watch = await scripts(page);
    await page.goto('/');
    await expectNoEngine(page, watch, 'gpu');
  });

  test('a laptop whose every frame is slow: the still stands, for the cadence', async ({ page }) => {
    test.skip(await isSoftware(page), 'a software rasteriser fails the GPU check first');
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb: FrameRequestCallback) =>
        raf((t) => {
          const start = performance.now();
          while (performance.now() - start < 30) {
            /* a slow machine's frame */
          }
          cb(t);
        });
    });
    const watch = await scripts(page);
    await page.goto('/');
    await expectNoEngine(page, watch, 'cadence');
  });
});

const d3d11 = /Direct3D\s*11|\bD3D11\b/i;

async function toWork(page: Page) {
  await page.locator('.site-nav a[href="/work/"]').click();
  await expect(page).toHaveURL('/work/');
  await expect(page.locator('main')).toHaveAttribute('data-page', 'work');
  await expect(page.locator('.band__still:not(.is-waiting)')).toHaveAttribute('data-page', 'work');
}

async function expectPlates(page: Page, scene: 'home' | 'work') {
  const html = page.locator('html');
  // A handle may exist for minutes before ANGLE presents a frame. Only the initial compile gets extra time.
  const cold = process.platform === 'win32' && scene === 'home';
  await expect(html).toHaveClass(/\bink-live\b/, { timeout: cold ? 190_000 : 30_000 });
  await settle(page);
  await expect(html).toHaveAttribute('data-live', 'on');
  await expect(html).toHaveAttribute('data-plates', 'on', { timeout: 20_000 });
  const state = await page.evaluate(() => (window as PaintingWindow).__ink!.stats());
  expect(state).toMatchObject({
    mode: 'webgl',
    software: false,
    stretch: PLACES[scene].stretch,
    plates: { on: true },
    stage: { ready: true },
  });
  expect(state.presents).toBeGreaterThan(0);
}

const washStats = (page: Page) => page.evaluate(() => (window as PaintingWindow).__inkWash!.stats());

/** Compare composited pixels away from the header and the text. Hiding just the wash supplies the underlying
 * still as a control. A direct WebGL readback could stall the device or sample an already discarded frame. */
async function expectMovingInk(page: Page) {
  const { default: sharp } = await import('sharp');
  const box = (await page.locator('canvas.wash').boundingBox())!;
  const clip = { x: box.x + box.width / 2, y: box.y + box.height / 3, width: box.width / 2, height: box.height / 2 };
  const sample = async (style?: string) =>
    sharp(await page.screenshot({ clip, style, scale: 'css' }))
      .greyscale()
      .raw()
      .toBuffer();
  const advance = async (seconds: number) => {
    const start = await washStats(page);
    await expect.poll(async () => (await washStats(page)).elapsed).toBeGreaterThan(start.elapsed + seconds);
  };
  await advance(1); // beyond the entrance fade
  const first = await sample();
  await advance(0.5);
  const next = await sample();
  const still = await sample('canvas.wash { visibility: hidden !important }');
  for (const [reason, reference] of [
    ['motion after the fade', first],
    ['ink over the still', still],
  ] as const) {
    expect(next.length).toBe(reference.length);
    // Ignore single-level rounding differences and isolated pixels.
    const changed = next.reduce((n, v, i) => n + Number(Math.abs(v - reference[i]) > 1), 0);
    expect(changed / next.length, reason).toBeGreaterThan(0.001);
  }
}

async function expectWash(page: Page, scene: 'home' | 'work', after = 0) {
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-painter', 'wash');
  await expect(html).toHaveAttribute('data-live', 'on');
  await settle(page);
  const canvas = page.locator('.band__still:not(.is-waiting) canvas.wash');
  await expect(canvas).toBeInViewport();
  const gpu = await canvas.evaluate((el: HTMLCanvasElement) => {
    const gl = el.getContext('webgl2')!;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)),
      ready: !!gl.getParameter(gl.CURRENT_PROGRAM) && !gl.isContextLost() && gl.getError() === gl.NO_ERROR,
    };
  });
  expect(gpu.renderer).toMatch(d3d11);
  expect(software(gpu.renderer)).toBe(false);
  expect(gpu.ready).toBe(true);
  const state = await washStats(page);
  expect(state).toMatchObject({ mode: 'webgl', page: scene, active: true, visible: true, drawn: state.changes });
  expect(state.changes).toBeGreaterThan(after);
  expect(state.complete).toBeGreaterThan(0);
  await expectMovingInk(page);
  expect((await washStats(page)).complete).toBeGreaterThan(state.complete);
  return state.changes;
}

async function checkWash(page: Page) {
  const home = await expectWash(page, 'home');
  await toWork(page);
  const work = await expectWash(page, 'work', home);

  const toggle = page.locator('.tail button.still-toggle');
  await toggle.click();
  await expect(toggle).toHaveAccessibleName('Resume motion');
  await expect(page.locator('html')).toHaveClass(/is-still/);
  await expect(page.locator('html')).toHaveAttribute('data-live', 'still');
  const paused = await washStats(page);
  expect(paused).toMatchObject({ active: false, pending: false });
  await scrollTo(page, 0);
  await expect(page.locator('canvas.wash')).toBeHidden();
  expect(await bandNow(page)).toMatchObject({ page: 'work', loaded: true, shown: true });
  expect((await washStats(page)).frames).toBe(paused.frames);
  await toggle.click();
  await expect(toggle).toHaveAccessibleName('Pause motion');
  await expect(page.locator('html')).not.toHaveClass(/is-still/);
  await scrollTo(page, 0);
  await expectWash(page, 'work', work);

  // Lose the actual drawing context. A clean fallback keeps the current picture and the header usable.
  await page.locator('canvas.wash').evaluate((canvas: HTMLCanvasElement) => {
    canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext();
  });
  await expect(page.locator('html')).toHaveAttribute('data-live', 'still');
  await expect(page.locator('html')).not.toHaveAttribute('data-painter');
  await expect(page.locator('canvas.wash')).toHaveCount(0);
  expect(await page.evaluate(() => '__inkWash' in window)).toBe(false);
  expect(await page.evaluate(() => performance.getEntriesByName('ink:still:lost').length)).toBeGreaterThan(0);
  expect(await bandNow(page)).toMatchObject({ page: 'work', loaded: true, shown: true });
  await page.locator('.site-nav a[href="/about/"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-page', 'about');
  await expect(page.locator('.band__still:not(.is-waiting)')).toHaveAttribute('data-page', 'about');
  await expect(page.locator('.band__transit')).toBeHidden();
  expect(await bandNow(page)).toMatchObject({ page: 'about', loaded: true, shown: true });
}

async function livePainting(page: Page, forcePlates = false) {
  const adapter = await renderer(page);
  if (forcePlates || process.env.CHROME_PATH) expect(software(adapter), 'hardware WebGL2 requested').toBe(false);
  test.skip(software(adapter), 'the live painting is judged on a hardware GPU');
  expect(adapter).not.toMatch(/^(webkit webgl|mozilla|)$/i);
  test.info().annotations.push({ type: 'renderer', description: adapter! });
  const wash = !forcePlates && d3d11.test(adapter!);
  if (!wash && process.platform === 'win32') test.setTimeout(240_000);
  if (forcePlates)
    await page.addInitScript(() => {
      (window as PaintingWindow).__inkLive = true;
    });

  const errors = watchErrors(page);
  const assets = await scripts(page);
  await page.goto('/');
  expect(await bandNow(page)).toMatchObject({ page: 'home', loaded: true });
  await expect(page.locator('html')).toHaveAttribute('data-live', /^(on|still)$/, { timeout: 20_000 });
  const startup = await page.evaluate(() => ({
    forced: !!(window as PaintingWindow).__inkLive,
    legacy: !!(window as PaintingWindow).__ink,
    live: document.documentElement.dataset.live,
    marks: performance
      .getEntriesByType('mark')
      .map((m) => m.name)
      .filter((n) => n.startsWith('ink:')),
  }));
  expect(startup, JSON.stringify(startup)).toMatchObject({ forced: forcePlates, legacy: !wash, live: 'on' });
  if (wash) {
    await checkWash(page);
  } else {
    await expectPlates(page, 'home');
    await toWork(page);
    await expectPlates(page, 'work');
  }
  const chunks = await assets.painting();
  expect(chunks[wash ? 'wash' : 'plates'].length, 'shader script for the live painter').toBeGreaterThan(0);
  expect(chunks[wash ? 'plates' : 'wash']).toEqual([]);
  const workers = await drawingWorkers(page, assets, !forcePlates);
  if (wash) expect(workers).toEqual([]);
  else expect(workers.length, 'the figure worker').toBeGreaterThan(0);
  expect(errors).toEqual([]);
}

test('a laptop with a GPU: the selected painter draws the band live and travels via the header', async ({ page }) => {
  await livePainting(page);
});

if (process.env.INK_FORCE_PLATES === '1') {
  test('diagnostic: forced plates on a hardware GPU', async ({ page }) => {
    await livePainting(page, true);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const r of ROUTES) {
    test(`${r.id}: the still and every word`, async ({ page, browser }) => {
      await page.goto(r.path);
      const b = await bandNow(page);
      expect(b.page).toBe(r.page);
      expect(b.loaded, 'the still has loaded').toBe(true);
      expect(b.height).toBeGreaterThan(100);
      await expect(page.locator('main h1')).toBeVisible();
      // what does nothing without a script is not offered
      await expect(page.locator('[aria-labelledby="questions-title"]')).toBeHidden();
      await expect(page.locator('.site-nav a')).toHaveCount(6);
      if (r.id === 'home') await expect(page.locator('main [data-pick]')).toHaveCount(8);
      // every line the page shows with JavaScript is there without it. (Left out: what only a script can do: the
      // live pieces, the buttons, the hour where he is.)
      const lines = (p: Page) =>
        p.evaluate(() =>
          document
            .querySelector('main')!
            .innerText.split('\n')
            .map((s) =>
              s
                .replace(/, \d{1,2}:\d{2} [ap]m there/, '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase(),
            )
            .filter(Boolean),
        );
      // Include text encountered at either end of a short or long document.
      const atTop = await lines(page);
      // (no script runs in this page, so no frame callback either: a plain scroll, then a moment for the styles)
      await page.evaluate(() => window.scrollTo(0, 1e6));
      await page.waitForTimeout(200);
      const without = new Set([...atTop, ...(await lines(page))]);
      const ctx = await browser.newContext({ javaScriptEnabled: true, reducedMotion: 'reduce' });
      const withJs = await ctx.newPage();
      await withJs.goto(new URL(r.path, page.url()).href);
      await withJs.waitForLoadState('load');
      // The title inside the cover note is prose with no script and an inline button
      // after hydration. Keep it in the comparison so every word is checked.
      await withJs.addStyleTag({
        content:
          'main [id^="hood-"], main [data-js-only], main button:not([data-cover-note]) { display: none !important; }',
      });
      const missing = (await lines(withJs)).filter((l) => !without.has(l));
      await ctx.close();
      expect(without.size).toBeGreaterThanOrEqual(r.id === '404' ? 2 : 3);
      expect(missing, 'lines shown only with JavaScript').toEqual([]);
    });
  }
});
