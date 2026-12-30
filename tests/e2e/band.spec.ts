import { expect, test, type Page } from '@playwright/test';
import {
  ENGINE_MARK,
  fontsReady,
  isSoftware,
  PHONE,
  ROUTES,
  scrollTo,
  settle,
  SMALL_PHONE,
  TABLET,
} from './support/pages';

/**
 * THE BAND (styles/band.css, components/layout/Band): the painting.
 *   - at a page's top it is a tall band across the top of the window (most of a laptop's window, never all of it),
 *     with that page's still loaded (every device, before and without any script); the page begins at its foot,
 *     where the painting has become the paper: its title there, the opening whole in the first window and the
 *     page's first part begun under it;
 *   - as the page is read it goes back into the distance and lies behind the page as its background (it draws away
 *     to the scroll's upper left, smaller, while a sheet of the page's paper comes up over it from its foot), still
 *     unrolling west; it does not stay on top and nothing of it stands over the words;
 *   - under reduced motion, or with "Still the landscape", it is a band at the page's top that leaves with the page,
 *     and nothing moves;
 *   - the engine is for wide screens with a hardware GPU only: a phone, a tablet, a quiet page, a page on Save-Data
 *     and a laptop without a GPU fetch none of it (0 engine bytes: no script holding its shaders, no worker);
 *   - without JavaScript every page still shows its still and all its words.
 * The tail carries the whole scroll in miniature (components/layout/ScrollMap).
 * CI has no GPU: there the probe keeps every page on its still, and the tests about the live engine skip.
 */

/** The band as it stands now: its box, its own scale, the paper over it (`veil`: how much of the window the sheet
 *  covers, from the window's foot up, 0 where there is none; `paper`: how much of the paper the sheet is; `edge`:
 *  where its upper edge stands in the window), how far its still has travelled west, what its still shows. */
const bandNow = (page: Page) =>
  page.evaluate(() => {
    const band = document.querySelector<HTMLElement>('.band')!;
    const r = band.getBoundingClientRect();
    const still = document.querySelector<HTMLElement>('.band__still:not(.is-waiting)');
    const img = still?.querySelector('img') ?? null;
    const m = (el: Element | null) => (el ? new DOMMatrixReadOnly(getComputedStyle(el).transform) : null);
    const veil = document.querySelector<HTMLElement>('.band-veil');
    const sheet = veil && getComputedStyle(veil).display !== 'none' ? veil : null;
    const edge = sheet ? sheet.getBoundingClientRect().top : innerHeight;
    return {
      veil: Math.min(1, Math.max(0, 1 - edge / innerHeight)),
      paper: sheet ? Number(getComputedStyle(sheet).opacity) : 0,
      edge,
      top: r.top,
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

/** Every script the page fetches from now on, with its body (read as it arrives), and every worker it starts. */
function scripts(page: Page) {
  const bodies: Array<Promise<{ url: string; body: string }>> = [];
  const workers: string[] = [];
  page.on('response', (r) => {
    if (r.request().resourceType() !== 'script') return;
    bodies.push(
      r.text().then(
        (body) => ({ url: r.url(), body }),
        () => ({ url: r.url(), body: '' }),
      ),
    );
  });
  page.on('worker', (w) => workers.push(w.url()));
  return {
    workers,
    /** the scripts fetched so far that hold the engine */
    async engine() {
      return (await Promise.all(bodies)).filter((s) => s.body.includes(ENGINE_MARK)).map((s) => s.url);
    },
    async count() {
      return (await Promise.all(bodies)).length;
    },
  };
}

/** The still stands for `reason` (the probe's QA mark names it), and nothing of the engine has been fetched. */
async function expectNoEngine(page: Page, watch: ReturnType<typeof scripts>, reason: string) {
  await expect(page.locator('html')).toHaveAttribute('data-live', 'still', { timeout: 15_000 });
  expect(await page.evaluate(() => !!(window as unknown as { __ink?: unknown }).__ink)).toBe(false);
  const marks = await page.evaluate(() => performance.getEntriesByType('mark').map((m) => m.name));
  expect(marks.filter((m) => m.startsWith('ink:still:'))).toEqual([`ink:still:${reason}`]);
  expect(await watch.count(), 'the page’s own scripts were seen').toBeGreaterThan(0);
  expect(await watch.engine(), 'scripts holding the engine').toEqual([]);
  expect(watch.workers, 'workers started').toEqual([]);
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
        // (it opens at full size: it fills the window's width and more, and stands 40 % of its height or more)
        expect(b.scale, r.id).toBe(1);
        expect(b.width, r.id).toBeGreaterThanOrEqual(b.window[0]);
        expect(b.height / b.window[1], r.id).toBeGreaterThan(0.4);
        expect(b.height / b.window[1], r.id).toBeLessThan(0.75);
        expect(b.page, r.id).toBe(r.page);
        expect(b.src, r.id).toContain(`/scenes/band/${r.page}-${size.part}`);
        expect(b.loaded, `${r.id}: the still has loaded`).toBe(true);
        expect(b.shown, `${r.id}: the still is in the window`).toBe(true);
      }
    });

    test('read one screen down, the painting has gone back into the paper: the page’s background, unrolling west', async ({
      page,
    }) => {
      for (const r of ROUTES.filter((x) => ['home', 'work', 'case', 'note', 'resume'].includes(x.id))) {
        await page.goto(r.path);
        await settle(page);
        const top = await bandNow(page);
        // (at the top it is the painting itself: the paper's edge lies at its foot, under the page's title, and
        // everything above that edge is clear)
        expect(top.edge, r.id).toBeGreaterThan(top.height * 0.8);
        expect(top.edge, r.id).toBeLessThanOrEqual(top.height);
        // on the way down the paper keeps ahead of the page: its edge is never under the page's first words
        const lead = () =>
          page.evaluate(() => {
            const title = document.querySelector('main .title')!.getBoundingClientRect();
            const veil = document.querySelector('.band-veil')!.getBoundingClientRect();
            return { title: title.top, edge: veil.top };
          });
        for (const part of [0.25, 0.5, 0.75]) {
          await scrollTo(page, top.edge * part);
          const now = await lead();
          expect(now.edge, `${r.id}: the paper’s edge, ${part} of the way up`).toBeLessThanOrEqual(now.title);
        }
        await scrollTo(page, top.window[1]);
        const read = await bandNow(page);
        // it has not gone with the page: still at the window's top, drawn away to its upper left, smaller, and
        // still as wide as the window...
        expect(read.top, r.id).toBeCloseTo(0, 0);
        expect(read.left, r.id).toBeCloseTo(0, 0);
        expect(read.scale, r.id).toBeGreaterThan(0.7);
        expect(read.scale, r.id).toBeLessThan(0.95);
        expect(read.left + read.width, r.id).toBeGreaterThanOrEqual(read.window[0]);
        // ...with the paper over the whole window: most of the paper, and some of the painting left
        expect(read.veil, r.id).toBe(1);
        expect(read.paper, r.id).toBeGreaterThan(0.7);
        expect(read.paper, r.id).toBeLessThan(0.95);
        // ...and it has unrolled west
        expect(read.west, `${r.id}: the still has travelled west`).toBeLessThan(-10);
        // the words lie over it: where a line of the page stands inside the painting's box, what is at that point
        // is the page, never the painting (read on a little where a picture, not a line, fills the window's top)
        const wordsOver = () =>
          page.evaluate(() => {
            const band = document.querySelector('.band')!.getBoundingClientRect();
            for (const el of document.querySelectorAll<HTMLElement>('main :is(p, li, h2, h3, dt, dd, td)')) {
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
        // back at the top it is the band again, the paper's edge back at its foot
        await scrollTo(page, 0);
        const back = await bandNow(page);
        expect(back.scale, r.id).toBeCloseTo(1, 3);
        expect(back.edge, r.id).toBeCloseTo(top.edge, 0);
      }
    });

    for (const quiet of ['reduced motion', 'Still the landscape'] as const) {
      test(`${quiet}: the painting is a band at the page’s top, and leaves with it`, async ({ page }) => {
        if (quiet === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
        else await page.addInitScript(() => localStorage.setItem('ink:still', '1'));
        for (const r of ROUTES.filter((x) => ['home', 'case'].includes(x.id))) {
          await page.goto(r.path);
          await settle(page);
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

/** Where the page's opening stands in the first window: its title, the block that holds it, what comes next on the
 *  page under it, what is inscribed (Home's brush script), the header's foot and the painting's (the band's box at
 *  the page's top: --band-h; the engine's anchor is taller). */
const openingNow = (page: Page) =>
  page.evaluate(() => {
    const box = (e: Element) => {
      const b = e.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, left: b.left, right: b.right };
    };
    // (the page's title: the first thing set in the ink; the Résumé's h1 is his name, lower, in the sheet)
    const title = document.querySelector('main .title')!;
    const art = document.querySelector('main .inscription__art');
    const next = title.parentElement!.nextElementSibling;
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--band-h)';
    document.body.append(probe);
    const band = probe.getBoundingClientRect().height;
    probe.remove();
    return {
      title: box(title),
      head: box(title.parentElement!),
      next: next ? box(next) : null,
      art: art ? box(art) : null,
      bar: document.querySelector('.site-header')!.getBoundingClientRect().bottom,
      band,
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
  test(`a laptop’s first window, ${use.width} × ${use.height}: the painting is tall, the page’s opening stands whole at its foot, and the page has begun under it`, async ({
    page,
  }) => {
    await page.setViewportSize(use);
    for (const r of ROUTES) {
      await page.goto(r.path);
      await fontsReady(page);
      const at = await openingNow(page);
      // the painting is tall: most of the window, and never all of it (no curtain)
      expect(at.band / at.win[1], `${r.id}: the painting’s height`).toBeGreaterThan(0.54);
      expect(at.band / at.win[1], `${r.id}: the painting’s height`).toBeLessThan(0.66);
      // the title begins at the painting's foot, where it has just become the paper: in the last of its box or
      // right under it, never up in the painting and never a gap below it
      expect(at.title.top, `${r.id}: the title’s top`).toBeGreaterThan(at.band * 0.9);
      expect(at.title.top, `${r.id}: the title’s top`).toBeLessThan(at.band + 64);
      // ...and never in the window's bottom third: the eye finds where to start reading
      expect(at.title.top / at.win[1], `${r.id}: the title’s top`).toBeLessThan(0.66);
      // the opening (the title and the line with it) is whole in the first window, clear of its foot...
      expect(at.head.bottom / at.win[1], `${r.id}: the opening’s foot`).toBeLessThan(0.82);
      // ...and the page has begun under it: what comes next starts in the window, with a seventh of it or more
      expect(at.next, `${r.id}: what comes after the opening`).not.toBeNull();
      expect(at.next!.top, `${r.id}: the next part’s top`).toBeGreaterThan(at.head.bottom - 1);
      expect(at.next!.top / at.win[1], `${r.id}: the next part’s top`).toBeLessThan(0.86);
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
      // (at the painting's foot, where it has become the paper: a note's title stands under its kicker)
      expect(at.title.top, `${r.id}: the title’s top`).toBeGreaterThan(at.band * 0.9);
      expect(at.title.top, `${r.id}: the title’s top`).toBeLessThan(at.band + 96);
      expect(at.title.top / at.win[1], `${r.id}: the title’s top`).toBeLessThan(0.62);
      expect(at.title.bottom / at.win[1], `${r.id}: the title’s foot`).toBeLessThan(0.9);
    }
  });
}

test('Home’s inscription ends above his name, however short the window', async ({ page }) => {
  // (the brush script and its seal stand in the sky; his name stands at the painting's foot: in a short window the
  // script is drawn smaller, styles/band.css .inscription__art)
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
    expect(at.title.top - at.art!.bottom, `${where}: the room between the seal and his name`).toBeGreaterThanOrEqual(8);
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
      const name = x(document.querySelector('.site-header__name')!);
      const words = [...document.querySelectorAll('.site-nav__list a')].map(x);
      const ask = x(document.querySelector('.ask-door')!);
      // his name is shown when it stands in the way home's row; where it has given way it lies under the row
      const shown = name.width > 2 && name.top < home.bottom - 1;
      return {
        seal: [seal.left, seal.right] as const,
        name: shown ? { right: name.right, whole: name.bottom <= home.bottom + 0.5 && name.right <= home.right } : null,
        words: words.map((w) => [w.left, w.right] as const),
        ask: [ask.left, ask.right] as const,
        wide: document.documentElement.scrollWidth,
      };
    });
    expect(row.words.length, `${width} px`).toBe(5);
    expect(row.seal[0], `${width} px: the seal is inside the window`).toBeGreaterThanOrEqual(0);
    if (row.name) expect(row.name.whole, `${width} px: his name is whole or not shown at all`).toBe(true);
    if (width >= 640) expect(row.name, `${width} px: his name stands beside the seal`).not.toBeNull();
    // (each thing in the row stands clear of the one before it, and the last inside the window)
    let edge = Math.max(row.seal[1], row.name?.right ?? 0);
    for (const [left, right] of [...row.words, row.ask]) {
      expect(left, `${width} px: the row’s things stand apart`).toBeGreaterThan(edge + 2);
      edge = right;
    }
    expect(edge, `${width} px: the Ask is inside the window`).toBeLessThanOrEqual(width);
    expect(row.wide, `${width} px: the page is as wide as the window`).toBe(width);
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
          const home = a.classList.contains('site-header__home');
          const word = home ? a.querySelector('.site-header__name')! : a;
          return {
            href: a.getAttribute('href'),
            current: a.hasAttribute('aria-current'),
            weight: Number(getComputedStyle(home ? a : word).fontWeight),
            stroke: new DOMMatrixReadOnly(getComputedStyle(word, '::after').transform).a,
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
      expect(lefts.length, r.id).toBe(5);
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

test('the tail carries the whole scroll: six places named, each a link, the strip fetched as the tail nears', async ({
  page,
}) => {
  for (const use of [PHONE.viewport, { width: 1440, height: 900 }]) {
    await page.setViewportSize(use);
    // (the Résumé: a long page, so the tail is far from the first window whatever the window)
    await page.goto('/resume/');
    await settle(page);
    const map = page.locator('.tail nav.scrollmap');
    await expect(map).toHaveCount(1);
    expect(await map.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual([
      '/',
      '/about/',
      '/work/',
      '/writing/',
      '/resume/',
      '/contact/',
    ]);
    // (at the page's top the tail is far off: its picture is not asked for with the first screen's)
    const art = map.locator('img');
    await expect(art).toHaveCount(0);
    await scrollTo(page, 1e6);
    await expect.poll(() => art.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    // (the current place's name is in the window: a narrow strip opens on it)
    const name = await map.locator('a[aria-current] .scrollmap__name').boundingBox();
    expect(name!.x).toBeGreaterThanOrEqual(0);
    expect(name!.x + name!.width).toBeLessThanOrEqual(use.width);
    // you are here: the mist lies over every place but this page's, where it is lifted
    await expect
      .poll(() =>
        map
          .locator('a')
          .evaluateAll((as) =>
            as.map((a) => [
              a.getAttribute('href'),
              Number(getComputedStyle(a.querySelector('.scrollmap__mist')!).opacity),
            ]),
          ),
      )
      .toEqual([
        ['/', 1],
        ['/about/', 1],
        ['/work/', 1],
        ['/writing/', 1],
        ['/resume/', 0],
        ['/contact/', 1],
      ]);
    // (the mists reach no further than the strip: the pan is exactly as long as the strip)
    expect(
      await map.locator('.scrollmap__pan').evaluate((el) => {
        const strip = el.querySelector('.scrollmap__strip')!.getBoundingClientRect();
        return Math.abs(el.scrollWidth - strip.width);
      }),
    ).toBeLessThan(2);
  }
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
          const watch = scripts(page);
          await page.goto(r.path);
          await settle(page);
          // (read to the end and back, so everything a page fetches late has been asked for)
          await scrollTo(page, 1e6);
          await scrollTo(page, 0);
          await page.waitForLoadState('networkidle');
          await expectNoEngine(page, watch, 'narrow');
          page.removeAllListeners('response');
          page.removeAllListeners('worker');
        }
      });
    });
  }

  for (const quiet of ['reduced motion', 'Still the landscape', 'Save-Data'] as const) {
    test(`a laptop, ${quiet}: the still stands and no engine byte is fetched`, async ({ page }) => {
      if (quiet === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
      else if (quiet === 'Still the landscape') await page.addInitScript(() => localStorage.setItem('ink:still', '1'));
      else
        await page.addInitScript(() => {
          Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
        });
      const watch = scripts(page);
      await page.goto('/');
      await page.waitForLoadState('load');
      // (long enough for the engine to have been asked for, had it been: the first paint, the idle moment's 1.5 s
      // ceiling and the probe's 1.5 s)
      await page.waitForTimeout(3500);
      await expectNoEngine(page, watch, quiet === 'Save-Data' ? 'save-data' : 'quiet');
    });
  }

  test('a laptop without a hardware GPU: the still stands, for the GPU', async ({ page }) => {
    // (a WebGL2 context asked for with failIfMajorPerformanceCaveat is refused: a GPU-less machine. CI's own
    // software renderer is refused by its name, the probe's second check, without this.)
    await page.addInitScript(() => {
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
    const watch = scripts(page);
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
    const watch = scripts(page);
    await page.goto('/');
    await expectNoEngine(page, watch, 'cadence');
  });
});

test('a laptop with a GPU: the engine comes, paints the band live, and travels to the next place', async ({ page }) => {
  test.skip(await isSoftware(page), 'the live painting is judged on a hardware GPU');
  // (about the live engine: the probe's cadence check is skipped, so a busy test machine cannot refuse it)
  await page.addInitScript(() => {
    (window as unknown as { __inkLive: boolean }).__inkLive = true;
  });
  const watch = scripts(page);
  await page.goto('/');
  // the still is the first screen's painting, before the engine
  expect((await bandNow(page)).page).toBe('home');
  await expect(page.locator('html')).toHaveAttribute('data-live', 'on', { timeout: 20_000 });
  const ink = () =>
    page.evaluate(() => {
      const L = (window as any).__ink;
      return L ? { mode: L.mode, stretch: Math.round(L.stats().stretch), plates: !!L.stats().plates?.on } : null;
    });
  await expect.poll(async () => (await ink())?.mode, { timeout: 20_000 }).toBe('webgl');
  // (this is how the other tests know the engine's script: the one that holds its shaders)
  expect((await watch.engine()).length, `a script holding "${ENGINE_MARK}"`).toBeGreaterThan(0);
  expect(watch.workers.length, 'the figure worker').toBeGreaterThan(0);
  await settle(page);
  expect((await ink())!.stretch).toBe(0);
  // the plates (the live stage's layers) take over from the canvas once the first scene has landed
  await expect(page.locator('html')).toHaveAttribute('data-plates', 'on', { timeout: 20_000 });
  // a page change is the painting's own travel: it arrives at Work's place
  await page.locator('.site-nav a[href="/work/"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-page', 'work');
  await expect.poll(async () => (await ink())?.stretch, { timeout: 10_000 }).toBe(1);
  await expect(page.locator('html')).toHaveAttribute('data-live', 'on');
});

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
      await expect(page.locator('.ask-door')).toBeHidden();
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
      // (where the band moves with the page, the line under the title is read at the page's top and the next
      // place's name at its end: each is out of sight, and out of innerText, at the other)
      const atTop = await lines(page);
      // (no script runs in this page, so no frame callback either: a plain scroll, then a moment for the styles)
      await page.evaluate(() => window.scrollTo(0, 1e6));
      await page.waitForTimeout(200);
      const without = new Set([...atTop, ...(await lines(page))]);
      const ctx = await browser.newContext({ javaScriptEnabled: true, reducedMotion: 'reduce' });
      const withJs = await ctx.newPage();
      await withJs.goto(new URL(r.path, page.url()).href);
      await withJs.waitForLoadState('load');
      await withJs.addStyleTag({
        content: 'main [id^="hood-"], main [data-js-only], main button { display: none !important; }',
      });
      const missing = (await lines(withJs)).filter((l) => !without.has(l));
      await ctx.close();
      expect(without.size).toBeGreaterThan(3);
      expect(missing, 'lines shown only with JavaScript').toEqual([]);
    });
  }
});
