import { expect, test, type Page, type Route } from '@playwright/test';
import { fontsReady, homeWritten, settle } from './support/pages';

/**
 * HOME'S WRITTEN PIECE (features/home/Written, features/home/piece.ts, styles/opening.css): under Home's painting,
 * brush writing is written in as the page arrives, then stands. Two pieces are built for a comparison, one switch
 * at build time between them (the page says which it carries, support/pages.ts homeWritten):
 *
 *   the poem    the two lines Home's sky carried, across the room under the painting in one hand; its line in
 *               English and his name with the seal are its caption; the shelf comes after the first window
 *   the title   two large characters at the left; the sky keeps its inscription; the shelf stands beside them
 *
 * What is checked here, on either: it is written and not wiped (the ink is where the brush has been along each
 * stroke's own centre line, in the sheet's order and time, and nowhere the brush has not been); it takes a hand's
 * time and any input finishes it; nothing runs once it stands; with nothing allowed to move, with the landscape
 * stilled, and with no script it stands written from the first paint, in the same place; it is written again on
 * every arrival, only once the painting rests, and goes with the painting when Home is left; his name is the page's
 * one <h1>, a signature at reading size; and no word lies over the brush strokes.
 */
const LAPTOP = { width: 1512, height: 777 };
const SIZES = [
  LAPTOP,
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
  { width: 320, height: 690 },
];

interface Handle {
  ms: number;
  seek(ms: number): void;
}
type Box = { left: number; top: number; right: number; bottom: number };

const piece = (page: Page) => page.locator('main .written');
const stands = (page: Page) =>
  expect(piece(page)).toHaveAttribute('data-state', /^(written|done)$/, { timeout: 15_000 });

/** Home's opening as it stands in the window now. */
const homeNow = (page: Page) =>
  page.evaluate(() => {
    const r1 = (v: number) => Math.round(v * 10) / 10;
    const box = (sel: string): Box | null => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { left: r1(b.left), top: r1(b.top), right: r1(b.right), bottom: r1(b.bottom) };
    };
    const written = document.querySelector('main .written')!.getBoundingClientRect();
    const folio = document.querySelector('main .folio')!;
    const H = innerHeight;
    // What lies across the window's foot, and what lies over the writing: a word, a picture or a control may do
    // neither. (The piece's own picture and canvas are the writing.)
    const cut: string[] = [];
    const over: string[] = [];
    let last = 0;
    const shown = (el: Element) =>
      !el.closest('.visually-hidden') && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const note = (b: DOMRect, what: string) => {
      if (b.width < 1 || b.height < 1 || b.right <= 0 || b.left >= innerWidth) return;
      if (b.top < H - 0.5 && b.bottom > H + 0.5) cut.push(what);
      else if (b.bottom <= H + 0.5) last = Math.max(last, b.bottom);
      if (b.left < written.right && b.right > written.left && b.top < written.bottom && b.bottom > written.top)
        over.push(what);
    };
    for (const root of [folio, document.querySelector('main .inscription'), document.querySelector('.site-header')]) {
      if (!root) continue;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.textContent?.trim();
        if (!text || !n.parentElement || !shown(n.parentElement)) continue;
        const words = document.createRange();
        words.selectNodeContents(n);
        for (const b of words.getClientRects()) note(b, `“${text.slice(0, 28)}”`);
      }
      for (const el of root.querySelectorAll('img, svg, canvas, video, input, button'))
        if (shown(el) && !el.closest('.written')) note(el.getBoundingClientRect(), `<${el.tagName.toLowerCase()}>`);
    }
    const name = document.querySelector<HTMLElement>('main h1')!;
    const art = document.querySelector<HTMLImageElement>('main .written__art')!;
    return {
      written: box('main .written')!,
      by: box('main .written__by')!,
      name: box('main h1')!,
      nameSize: parseFloat(getComputedStyle(name).fontSize),
      said: [...document.querySelectorAll('main .written__en > *')].map((el) => el.textContent ?? ''),
      shelf: box('main .folio > section')!,
      sky: box('main .inscription__art'),
      seals: document.querySelectorAll('main .written__by .seal').length,
      art: { seen: getComputedStyle(art).opacity, src: (art.currentSrc || art.src).split('/').pop() ?? '' },
      canvas: document.querySelectorAll('main .written canvas').length,
      bar: document.querySelector('.site-header')!.getBoundingClientRect().bottom,
      band: r1(document.querySelector('.band-anchor')!.getBoundingClientRect().bottom),
      flow: r1(parseFloat(getComputedStyle(document.querySelector('main')!).paddingTop)),
      cut: [...new Set(cut)],
      over: [...new Set(over)],
      foot: r1(H - last),
      wide: document.documentElement.scrollWidth,
    };
  });

for (const size of SIZES) {
  test(`${size.width} × ${size.height}: the writing stands under the painting, whole in the first window`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await fontsReady(page);
    await stands(page);
    const which = await homeWritten(page);
    const at = await homeNow(page);
    const laptop = size.width >= 992;

    // the piece: its heads stand up in the mist at the painting's foot, and it is whole in the first window
    expect(at.written.top, 'the writing’s heads, against the painting’s foot').toBeLessThan(at.band);
    expect(at.written.top, 'the writing’s heads, against where the page begins').toBeLessThan(at.flow);
    expect(at.written.top, 'the writing’s heads, under the header').toBeGreaterThan(at.bar);
    expect(at.band - at.written.top, 'how far the heads stand up into the painting').toBeLessThanOrEqual(
      laptop ? size.height * 0.2 : 64,
    );
    expect(at.written.bottom, 'the writing’s foot').toBeLessThan(size.height);
    expect(at.written.left).toBeGreaterThanOrEqual(0);
    expect(at.written.right).toBeLessThanOrEqual(size.width);
    expect(at.wide, 'nothing runs off sideways').toBe(size.width);

    // his name: the page's one <h1>, a signature at reading size by the writing, whole in the first window
    await expect(page.locator('main h1')).toHaveCount(1);
    await expect(page.locator('main h1')).toHaveText(
      (await page.locator(".site-nav a[href='/']").getAttribute('data-place'))!,
    );
    expect(at.nameSize, 'his name’s size (px)').toBeGreaterThanOrEqual(16);
    expect(at.nameSize, 'his name’s size (px)').toBeLessThanOrEqual(20);
    expect(at.name.bottom, 'his name’s foot').toBeLessThan(size.height);

    // no word, picture or control lies over the brush strokes
    expect(at.over, 'what lies over the writing').toEqual([]);

    // the seal stays sparse: the header's, and one more in the window (by the poem; or the sky's own, kept)
    if (which === 'poem') {
      expect(at.sky, 'the sky’s inscription gives its place up').toBeNull();
      expect(at.seals, 'the seal by the writing').toBe(1);
      // its line in English is the writing's caption: two lines and where they are from, under the writing
      expect(at.said).toHaveLength(3);
      expect(at.by.top, 'the caption comes under the writing').toBeGreaterThanOrEqual(at.written.bottom);
    } else {
      expect(at.sky, 'the sky keeps its inscription').not.toBeNull();
      expect(at.sky!.bottom, 'the sky’s seal ends above the writing').toBeLessThan(at.written.top - 8);
      expect(at.seals, 'no second seal by the title').toBe(0);
      expect(at.said, 'nothing is said by the title').toEqual([]);
    }

    if (laptop) {
      // the first window ends on something whole, with paper under it
      expect(at.cut, 'cut by the window’s foot').toEqual([]);
      expect(at.foot, 'paper above the window’s foot').toBeGreaterThanOrEqual(8);
      if (which === 'poem') {
        // the poem runs across the page in one line, and the shelf comes after the first window
        expect(at.written.right - at.written.left).toBeGreaterThan(size.width * 0.8);
        expect(at.shelf.top, 'the shelf begins under the first window').toBeGreaterThanOrEqual(size.height - 0.5);
      } else {
        // the title stands at the left, as tall as the room; the shelf beside it, on the line a first thing has
        expect(at.written.right, 'the title keeps to the left').toBeLessThan(size.width * 0.5);
        expect(at.shelf.left, 'the shelf stands beside the title').toBeGreaterThan(at.written.right);
        expect(Math.abs(at.shelf.top - at.flow), 'the shelf’s top, against where the page begins').toBeLessThanOrEqual(
          4,
        );
        expect(at.name.left, 'his name at the title’s foot').toBeGreaterThanOrEqual(at.written.right);
        expect(at.name.right, 'his name ends before the shelf').toBeLessThan(at.shelf.left);
      }
    } else {
      // a phone: the writing right under the painting, then what stands by it, then the shelf
      expect(at.written.top, 'the writing comes right under the painting').toBeGreaterThanOrEqual(at.band - 64);
      expect(at.name.top, 'his name comes under the writing').toBeGreaterThanOrEqual(at.written.bottom);
      expect(at.shelf.top, 'the shelf comes under his name').toBeGreaterThanOrEqual(at.name.bottom);
    }
  });
}

// ------------------------------------------------------------------ written, not wiped
/** The sheet the page writes from (its picture names it), and where each of its points lies on the canvas. */
async function sheet(page: Page) {
  return page.evaluate(async () => {
    const art = document.querySelector<HTMLImageElement>('main .written__art')!;
    const url = (art.currentSrc || art.src).replace(/-\d+\.webp/, '.json');
    const data = (await (await fetch(url)).json()) as { w: number; h: number; ms: number; s: number[][] };
    const points: { t: number; x: number; y: number; stroke: number }[] = [];
    data.s.forEach((row, stroke) => {
      let t = 0;
      for (let i = 0; i < row.length; i += 4) {
        t += row[i]! / 10;
        points.push({ t, x: row[i + 1]! / 10 / data.w, y: row[i + 2]! / 10 / data.h, stroke });
      }
    });
    return { ms: data.ms, strokes: data.s.length, points };
  });
}

/** Which of the sheet's points carry ink on the page's canvas now (the centre of the brush at each). */
const inked = (page: Page, points: { x: number; y: number }[]) =>
  page.evaluate((pts) => {
    const canvas = document.querySelector<HTMLCanvasElement>('main .written canvas')!;
    const { data, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    return pts.map(({ x, y }) => {
      const px = Math.min(width - 1, Math.max(0, Math.round(x * width)));
      const py = Math.min(height - 1, Math.max(0, Math.round(y * height)));
      return data[(py * width + px) * 4 + 3]! > 6;
    });
  }, points);

test.describe('written, never wiped', () => {
  test.use({ viewport: LAPTOP });

  test('the ink is where the brush has been, stroke by stroke in the sheet’s order, and nowhere else', async ({
    page,
  }) => {
    await page.goto('/');
    await settle(page);
    await stands(page);
    const which = await homeWritten(page);
    const s = await sheet(page);
    // a hand's time: the poem about three seconds and never more, the title well under two
    expect(s.ms).toBeLessThanOrEqual(which === 'poem' ? 3000 : 1800);
    expect(s.ms).toBeGreaterThanOrEqual(which === 'poem' ? 1800 : 900);
    expect(await page.evaluate(() => (window as unknown as { __written: Handle }).__written.ms)).toBe(s.ms);
    // every stroke begins after the one before it has begun: one hand, one order
    const starts = Array.from({ length: s.strokes }, (_, i) => s.points.find((p) => p.stroke === i)!.t);
    for (let i = 1; i < starts.length; i++)
      expect(starts[i]!, `stroke ${i} begins`).toBeGreaterThanOrEqual(starts[i - 1]!);

    const seek = (ms: number) =>
      page.evaluate((at) => (window as unknown as { __written: Handle }).__written.seek(at), ms);
    // the whole piece first: a few of the sheet's points lie where a dry brush left the paper bare, and are not
    // asked for on the way either
    await seek(s.ms);
    const whole = await inked(page, s.points);
    expect(whole.filter(Boolean).length / s.points.length, 'the whole piece: ink along its strokes').toBeGreaterThan(
      0.96,
    );
    await seek(-1);
    expect((await inked(page, s.points)).filter(Boolean).length, 'ink before the brush sets down').toBe(0);
    for (const part of [0.12, 0.33, 0.5, 0.71, 0.9]) {
      const now = s.ms * part;
      await seek(now);
      const ink = await inked(page, s.points);
      const all = s.points.map((p, i) => ({ ...p, on: ink[i]!, due: whole[i]! }));
      const share = (list: { on: boolean }[]) => list.filter((p) => p.on).length / Math.max(1, list.length);
      // where the brush has been, the piece's ink is all there
      const past = all.filter((p) => p.due && p.t <= now - 20);
      expect(share(past), `at ${Math.round(now)} ms: where the brush has been`).toBeGreaterThan(0.995);
      // where it has not been there is none (a stroke that crosses an earlier one finds ink at the crossing before
      // it gets there: nothing more)
      const ahead = all.filter((p) => p.t >= now + 60);
      expect(share(ahead), `at ${Math.round(now)} ms: where the brush has not been`).toBeLessThan(0.12);
      // and the strokes not yet begun are bare from end to end, save where they cross what is written
      const waiting = new Set(starts.flatMap((t, i) => (t >= now + 60 ? [i] : [])));
      expect(
        share(all.filter((p) => waiting.has(p.stroke))),
        `at ${Math.round(now)} ms: strokes not yet begun`,
      ).toBeLessThan(0.1);
    }
  });

  for (const input of ['a key', 'the wheel', 'a press'] as const) {
    test(`${input} finishes it at once`, async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { __wrote: { began: number; stood: number } };
        w.__wrote = { began: 0, stood: 0 };
        new MutationObserver(() => {
          const el = document.querySelector<HTMLElement>('main .written');
          if (!el) return;
          if (!w.__wrote.began && el.querySelector('canvas')) w.__wrote.began = performance.now();
          if (!w.__wrote.stood && /^(written|done)$/.test(el.dataset.state ?? '')) w.__wrote.stood = performance.now();
        }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
      });
      await page.goto('/');
      await expect(page.locator('main .written canvas')).toHaveCount(1, { timeout: 15_000 });
      await expect(piece(page)).toHaveAttribute('data-state', 'writing');
      if (input === 'a key') await page.keyboard.press('Shift');
      else if (input === 'the wheel') await page.mouse.wheel(0, 1);
      else await page.mouse.click(LAPTOP.width * 0.5, LAPTOP.height * 0.3);
      await expect(piece(page)).toHaveAttribute('data-state', 'written', { timeout: 1000 });
      const s = await sheet(page);
      const wrote = await page.evaluate(
        () => (window as unknown as { __wrote: { began: number; stood: number } }).__wrote,
      );
      expect(wrote.stood - wrote.began, 'from the first stroke to the whole piece (ms)').toBeLessThan(s.ms - 300);
      // and it is whole
      expect((await inked(page, s.points)).filter(Boolean).length / s.points.length).toBeGreaterThan(0.96);
    });
  }
});

// ------------------------------------------------------------------ nothing runs once it stands
test.describe('once it stands', () => {
  // (below 1200 px the painting is its still: every animation frame asked for here is the page's own)
  test.use({ viewport: { width: 1100, height: 700 } });

  test('nothing runs', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __frames: number };
      w.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => {
        w.__frames += 1;
        return raf(f);
      };
    });
    await page.goto('/');
    await settle(page);
    await expect(page.locator('html')).toHaveClass(/controls-ready/);
    await expect(piece(page)).toHaveAttribute('data-state', 'written', { timeout: 15_000 });
    await page.waitForTimeout(900);
    const frames = () => page.evaluate(() => (window as unknown as { __frames: number }).__frames);
    const idle = await frames();
    await page.waitForTimeout(700);
    expect(await frames(), 'animation frames asked for once the writing stands').toBe(idle);
    expect(
      await page.evaluate(() => document.getAnimations().filter((a) => a.timeline === document.timeline).length),
    ).toBe(0);
  });
});

// ------------------------------------------------------------------ where nothing may move
/** A load of Home that never shifts: what the browser itself reports, and the piece's box. */
async function load(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __shift: number };
    w.__shift = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[])
        if (!e.hadRecentInput) w.__shift += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/');
  await fontsReady(page);
}
const shift = (page: Page) => page.evaluate(() => (window as unknown as { __shift: number }).__shift);

for (const size of [LAPTOP, { width: 390, height: 844 }]) {
  test.describe(`standing written from the first paint, ${size.width} × ${size.height}`, () => {
    test.use({ viewport: size });

    test('written in: the room is the piece’s from the first paint, and nothing shifts', async ({ page }) => {
      await load(page);
      const first = await homeNow(page);
      await stands(page);
      await page.waitForTimeout(300);
      const after = await homeNow(page);
      expect(after.written).toEqual(first.written);
      expect(after.name).toEqual(first.name);
      expect(after.shelf).toEqual(first.shelf);
      expect(after.canvas, 'the canvas the brush wrote on is the piece').toBe(1);
      expect(await shift(page), 'layout shift').toBe(0);
    });

    test('reduced motion, and the landscape stilled: it stands, in the same place', async ({ page }) => {
      await load(page);
      await stands(page);
      const moving = await homeNow(page);
      for (const quiet of ['reduced motion', 'Pause motion'] as const) {
        if (quiet === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
        else {
          await page.emulateMedia({ reducedMotion: 'no-preference' });
          await page.evaluate(() => localStorage.setItem('ink:still', '1'));
        }
        // (the application's scripts held back: what stands is the page's own picture, from its first paint)
        let free = () => {};
        const held = new Promise<void>((done) => (free = done));
        const hold = async (route: Route) => {
          await held;
          await route.continue().catch(() => {});
        };
        await page.route('**/_next/**/*.js*', hold);
        await page.goto('/', { waitUntil: 'commit' });
        await expect(page.locator('main .written__art')).toHaveCSS('opacity', '1');
        await expect(page.locator('main .written canvas')).toHaveCount(0);
        free();
        await page.unroute('**/_next/**/*.js*', hold);
        await fontsReady(page);
        await expect(piece(page), quiet).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
        const still = await homeNow(page);
        expect(still.canvas, `${quiet}: no canvas`).toBe(0);
        expect(still.art.seen, `${quiet}: the picture`).toBe('1');
        expect(still.written, `${quiet}: the writing’s box`).toEqual(moving.written);
        expect(still.name, `${quiet}: his name’s box`).toEqual(moving.name);
        expect(await shift(page), `${quiet}: layout shift`).toBe(0);
      }
    });

    test('the landscape stilled while it stands: the picture takes the canvas’s place', async ({ page }) => {
      await page.goto('/');
      await settle(page);
      await stands(page);
      const before = await homeNow(page);
      const toggle = page.locator('.tail button.still-toggle');
      await toggle.press('Space');
      await expect(page.locator('html')).toHaveClass(/is-still/);
      await expect(piece(page)).toHaveAttribute('data-state', 'done');
      await expect(page.locator('main .written canvas')).toHaveCount(0);
      await expect(page.locator('main .written__art')).toHaveCSS('opacity', '1');
      await toggle.press('Space');
      await expect(page.locator('html')).not.toHaveClass(/is-still/);
      await page.evaluate(() => scrollTo(0, 0));
      // (the band is laid out anew when the landscape is stilled: the piece's own size is what must hold)
      const after = await homeNow(page);
      expect(after.written.right - after.written.left).toBe(before.written.right - before.written.left);
      expect(after.written.bottom - after.written.top).toBe(before.written.bottom - before.written.top);
    });
  });
}

test.describe('with no script', () => {
  test.use({ viewport: LAPTOP, javaScriptEnabled: false });

  test('it stands written, in the same place as where it is written in', async ({ page, browser }) => {
    await page.goto('/');
    const box = (p: Page) =>
      p.evaluate(() => {
        const art = document.querySelector<HTMLImageElement>('main .written__art')!;
        const b = art.getBoundingClientRect();
        const n = document.querySelector('main h1')!.getBoundingClientRect();
        return {
          art: [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 10) / 10),
          name: [n.left, n.top].map((v) => Math.round(v * 10) / 10),
          seen: getComputedStyle(art).opacity,
          loaded: art.complete && art.naturalWidth > 0,
          canvas: document.querySelectorAll('main .written canvas').length,
        };
      });
    await expect.poll(async () => (await box(page)).loaded).toBe(true);
    const bare = await box(page);
    expect(bare.seen).toBe('1');
    expect(bare.canvas).toBe(0);
    const context = await browser.newContext({ viewport: LAPTOP, javaScriptEnabled: true });
    const live = await context.newPage();
    await live.goto(page.url());
    await stands(live);
    const written = await box(live);
    await context.close();
    expect(bare.art).toEqual(written.art);
    expect(bare.name).toEqual(written.name);
  });
});

// ------------------------------------------------------------------ on every arrival
/**
 * Every painted frame from now on: whether the scroll is travelling, the piece's state on Home's page, whether it
 * has a canvas, and whether the finished writing rides in the names' layer (read back with `watched`).
 */
interface Seen {
  page: string;
  travelling: boolean;
  state: string;
  canvas: boolean;
  riding: [number, number] | null;
}
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __seen?: Seen[] };
    // (one watcher a window: a second asking only begins the record again)
    if (w.__seen) {
      w.__seen.length = 0;
      return;
    }
    const seenNow: Seen[] = (w.__seen = []);
    const tick = () => {
      const el = document.querySelector<HTMLElement>('main .written');
      const copy = document.querySelector<HTMLElement>('.open-ride > span > img');
      const ride = copy?.closest<HTMLElement>('.open-ride');
      const seen =
        !!copy &&
        !!ride &&
        getComputedStyle(ride).display !== 'none' &&
        getComputedStyle(copy.parentElement!).visibility === 'visible';
      const b = seen ? copy.getBoundingClientRect() : null;
      seenNow.push({
        page: document.getElementById('main')?.dataset.page ?? '',
        travelling: /\bis-(titling|title-fade|pulling|lifting)\b/.test(document.documentElement.className),
        state: el?.dataset.state ?? '',
        canvas: !!el?.querySelector('canvas'),
        riding: b ? [Math.round(b.left), Math.round(b.top)] : null,
      });
      requestAnimationFrame(tick);
    };
    tick();
  });
const watched = (page: Page) => page.evaluate(() => (window as unknown as { __seen: Seen[] }).__seen);

async function ready(page: Page, path: string) {
  await page.goto(path);
  await settle(page);
  await expect(page.locator('html')).toHaveClass(/controls-ready/);
  if (await piece(page).count()) await stands(page);
}

/** The frames of an arrival at Home: nothing is written while the scroll travels, then the brush writes it. */
function expectWrittenOnArrival(frames: Seen[]) {
  const home = frames.filter((f) => f.page === 'home');
  expect(home.length, 'frames on Home').toBeGreaterThan(10);
  for (const f of frames) {
    expect(f.riding, 'finished writing travelling toward Home').toBeNull();
    if (f.travelling) expect(f.canvas, 'the brush at work while the scroll travels').toBe(false);
  }
  expect(
    home.some((f) => f.state === 'writing' && f.canvas && !f.travelling),
    'the brush wrote it once the scroll was at rest',
  ).toBe(true);
  expect(home[home.length - 1]!.state).toBe('written');
}

test.describe('on every arrival', () => {
  test.use({ viewport: LAPTOP });

  for (const [from, how] of [
    ['/about/', 'a pressed neighbour'],
    ['/contact/', 'a pressed far name'],
  ] as const) {
    test(`${how}, from ${from}: nothing stands at Home’s place on the way, then it is written`, async ({ page }) => {
      await ready(page, from);
      await watch(page);
      await page.locator(".site-nav a[href='/']").click();
      await expect(page.locator('main')).toHaveAttribute('data-page', 'home', { timeout: 10_000 });
      await expect(piece(page)).toHaveAttribute('data-state', 'written', { timeout: 15_000 });
      expectWrittenOnArrival(await watched(page));
    });
  }

  test('a pressed name from a page read to its end: the page comes back to its top, and it is written', async ({
    page,
  }) => {
    // (the page being put back at its top is not a reader's input: it must not finish the writing before it begins)
    await ready(page, '/about/');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(400);
    await watch(page);
    await page.locator(".site-nav a[href='/']").click();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'home', { timeout: 10_000 });
    await expect(piece(page)).toHaveAttribute('data-state', 'written', { timeout: 15_000 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
    const frames = await watched(page);
    expect(
      frames.some((f) => f.page === 'home' && f.state === 'writing' && f.canvas && !f.travelling),
      'the brush wrote it once the scroll was at rest',
    ).toBe(true);
  });

  test('Back and Forward: it leaves with the painting, and is written again on the way back', async ({ page }) => {
    await ready(page, '/');
    const stood = await homeNow(page);
    await watch(page);
    await page.locator(".site-nav a[href='/about/']").click();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'about', { timeout: 10_000 });
    await expect(page.locator('html')).not.toHaveClass(/is-titling|is-title-fade/, { timeout: 10_000 });
    // leaving Home, the finished writing went with the painting: from where it stood, off to the west
    const left = (await watched(page)).flatMap((f) => (f.riding ? [f.riding] : []));
    expect(left.length, 'frames with the writing on the scroll').toBeGreaterThan(3);
    expect(Math.abs(left[0]![0] - stood.written.left), 'it left from where it stood').toBeLessThanOrEqual(24);
    for (const [, top] of left) expect(Math.abs(top - stood.written.top), 'on its own line').toBeLessThanOrEqual(1);
    expect(Math.min(...left.map(([x]) => x)), 'it went west with its place').toBeLessThan(stood.written.left - 60);

    // Back: nothing stands at Home's place on the way, then the brush writes it again
    await page.evaluate(() => ((window as unknown as { __seen: Seen[] }).__seen.length = 0));
    await page.goBack();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'home', { timeout: 10_000 });
    await expect(piece(page)).toHaveAttribute('data-state', 'written', { timeout: 15_000 });
    expectWrittenOnArrival(await watched(page));

    // Forward: Home's page is gone before the scroll moves, and its writing still goes with the painting
    await page.evaluate(() => ((window as unknown as { __seen: Seen[] }).__seen.length = 0));
    await page.goForward();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'about', { timeout: 10_000 });
    await expect(page.locator('html')).not.toHaveClass(/is-titling|is-title-fade/, { timeout: 10_000 });
    const again = (await watched(page)).flatMap((f) => (f.riding ? [f.riding] : []));
    expect(again.length, 'frames with the writing on the scroll, Forward').toBeGreaterThan(3);
    for (const [, top] of again) expect(Math.abs(top - stood.written.top), 'on its own line').toBeLessThanOrEqual(1);
  });

  test('a third arrival in one visit is written like the first', async ({ page }) => {
    await ready(page, '/');
    for (const turn of [2, 3]) {
      await page.locator(".site-nav a[href='/about/']").click();
      await expect(page.locator('main')).toHaveAttribute('data-page', 'about', { timeout: 10_000 });
      await expect(page.locator('html')).not.toHaveClass(/is-titling|is-title-fade/, { timeout: 10_000 });
      await watch(page);
      await page.locator(".site-nav a[href='/']").click();
      await expect(page.locator('main')).toHaveAttribute('data-page', 'home', { timeout: 10_000 });
      await expect(piece(page), `arrival ${turn}`).toHaveAttribute('data-state', 'written', { timeout: 15_000 });
      expectWrittenOnArrival(await watched(page));
    }
  });
});
