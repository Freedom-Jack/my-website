import { expect, test, type Page } from '@playwright/test';
import { hand } from './support/hand';
import { fontsReady, ROUTES, settle } from './support/pages';

/**
 * THE OPENING (components/page/Opening, styles/opening.css, styles/tokens.css ONE PLACE): the six places' pages open
 * as one object. One height of painting and one horizon, the place's name at one left edge on one baseline, and
 * nothing said beside it: on the name's line the page's own first thing begins, in one column on all six, whole in
 * the first window. And when a page arrives, by the hand or by a pressed name, the painting and the title stand
 * where they stood: every page once opened in its own format, and the painting moved at each arrival ("every
 * page's first component is different ... that is what makes it move").
 *
 * Everything here is measured in CSS px on the real pages, and nothing is lined up first: a frame is compared with
 * the next as it stands.
 */
const SIX = ROUTES.filter((r) => ['home', 'about', 'work', 'writing', 'resume', 'contact'].includes(r.id));
const LAPTOP = { width: 1512, height: 777 };
const SIZES = [
  LAPTOP,
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
  { width: 320, height: 690 },
];

interface Opening {
  /** the title's first letter, the line its letters stand on, and its box's top */
  left: number;
  baseline: number;
  top: number;
  size: string;
  face: string;
  /** the painting's box at the page's top, and where the river's waterline lies in it */
  band: { top: number; height: number; clip: number };
  water: number;
  /** where the page's first line begins under the painting */
  flow: number;
  /** what the opening says besides the place's name and its handles */
  said: string;
  /** the page's first thing (.open-rise): where it begins, and where its head is (its index, where it has one) */
  thing: { top: number; left: number; head: number };
  /** the form of every handle on the page */
  ways: string[];
  /** what the window's foot cuts: words, pictures and controls of the page lying across it */
  cut: string[];
  /** from the last whole thing in the window to the window's foot */
  foot: number;
  /** the document's breadth */
  wide: number;
}

/** The opening as it stands in the window now. */
const opening = (page: Page) =>
  page.evaluate((): Opening => {
    const r1 = (v: number) => Math.round(v * 10) / 10;
    const title = document.querySelector<HTMLElement>('main h1.open__name')!;
    const range = document.createRange();
    range.selectNodeContents(title);
    const probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0';
    title.prepend(probe);
    const baseline = probe.getBoundingClientRect().bottom;
    probe.remove();
    const anchor = document.querySelector('.band-anchor')!.getBoundingClientRect();
    const root = getComputedStyle(document.documentElement);
    const cs = getComputedStyle(title);
    const head = title.closest('.open')!.cloneNode(true) as HTMLElement;
    head.querySelectorAll('h1, .open__ways').forEach((el) => el.remove());
    const risen = document.querySelector('main .open-rise')!;
    const thing = risen.getBoundingClientRect();
    // Work's first thing is its index and its open leaf: beside one another on a laptop, the index first on a phone.
    const index = risen.previousElementSibling?.tagName === 'NAV' ? risen.previousElementSibling : risen;
    const ways = [...document.querySelectorAll('main .handles :is(a, button)')].map((el) => {
      const f = getComputedStyle(el);
      return [f.fontFamily, f.fontSize, f.fontWeight, f.letterSpacing].join(' | ');
    });
    // What lies across the window's foot. A sheet's own paper may run under it; a word, a picture or a control
    // may not.
    const H = innerHeight;
    const folio = document.querySelector('main .folio')!;
    const cut: string[] = [];
    let last = 0;
    const shown = (el: Element) =>
      !el.closest('.visually-hidden') && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const note = (b: DOMRect, what: string) => {
      if (b.width < 1 || b.height < 1 || b.right <= 0 || b.left >= innerWidth) return;
      if (b.top < H - 0.5 && b.bottom > H + 0.5) cut.push(what);
      else if (b.bottom <= H + 0.5) last = Math.max(last, b.bottom);
    };
    const walker = document.createTreeWalker(folio, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent?.trim();
      if (!text || !n.parentElement || !shown(n.parentElement)) continue;
      const words = document.createRange();
      words.selectNodeContents(n);
      for (const b of words.getClientRects()) note(b, `“${text.slice(0, 28)}”`);
    }
    for (const el of folio.querySelectorAll('img, svg, canvas, video, input, button'))
      if (shown(el)) note(el.getBoundingClientRect(), `<${el.tagName.toLowerCase()}>`);
    return {
      left: r1(range.getBoundingClientRect().left),
      baseline: r1(baseline),
      top: r1(title.getBoundingClientRect().top),
      size: cs.fontSize,
      face: [cs.fontFamily, cs.fontWeight, cs.fontStyle].join(' | '),
      band: {
        top: r1(anchor.top),
        height: r1(anchor.height),
        clip: r1(document.querySelector('.band__clip')!.getBoundingClientRect().height),
      },
      water: r1(anchor.height * parseFloat(root.getPropertyValue('--band-water'))),
      flow: r1(parseFloat(getComputedStyle(document.querySelector('main')!).paddingTop)),
      said: (head.textContent ?? '').trim(),
      thing: {
        top: r1(thing.top),
        left: r1(thing.left),
        head: r1(Math.min(thing.top, index.getBoundingClientRect().top)),
      },
      ways: [...new Set(ways)],
      cut: [...new Set(cut)],
      foot: r1(H - last),
      wide: document.documentElement.scrollWidth,
    };
  });

const near = (a: number, b: number, what: string, by = 1) =>
  expect(Math.abs(a - b), `${what}: ${a} against ${b}`).toBeLessThanOrEqual(by);

/** Six openings are one: the same title place and face, the same painting, the same line for what follows. */
function expectOne(all: { id: string; at: Opening }[]) {
  const [ref, ...rest] = all;
  for (const { id, at } of rest) {
    near(at.left, ref!.at.left, `${id}: the title's left edge`);
    near(at.baseline, ref!.at.baseline, `${id}: the title's baseline`);
    expect(at.size, `${id}: the title's size`).toBe(ref!.at.size);
    expect(at.face, `${id}: the title's face`).toBe(ref!.at.face);
    near(at.band.top, ref!.at.band.top, `${id}: the painting's top`);
    near(at.band.height, ref!.at.band.height, `${id}: the painting's height`);
    near(at.band.clip, ref!.at.band.clip, `${id}: the band's height`);
    near(at.water, ref!.at.water, `${id}: the waterline`);
    near(at.flow, ref!.at.flow, `${id}: where the page begins`);
  }
  // Nothing is said beside a place's name: the opening holds the name and, where the page keeps one there, a
  // handle. And every handle on the six pages has the one form.
  for (const { id, at } of all) expect(at.said, `${id}: words in the opening besides its name and handles`).toBe('');
  const forms = new Set(all.flatMap(({ at }) => at.ways));
  expect(forms.size, `the handles' form: ${[...forms].join(' / ')}`).toBe(1);
}

for (const size of SIZES) {
  test(`${size.width} × ${size.height}: the six places open as one`, async ({ page }) => {
    await page.setViewportSize(size);
    const all: { id: string; at: Opening }[] = [];
    for (const r of SIX) {
      await page.goto(r.path);
      await fontsReady(page);
      all.push({ id: r.id, at: await opening(page) });
      // the place's name is the page's one <h1>, and it is whole in the first window with the page's first line
      await expect(page.locator('main h1')).toHaveCount(1);
      const at = all[all.length - 1]!.at;
      expect(at.baseline, `${r.id}: the title's baseline`).toBeLessThan(size.height * 0.84);
      await expect(page.locator('main .open__line')).toHaveCount(0);
      expect(at.wide, `${r.id}: nothing runs off sideways`).toBe(size.width);
      if (size.width >= 992) {
        // The page's first thing begins on its name's line, in the one wide column...
        near(at.thing.top, at.top, `${r.id}: the first thing begins on the name's line`, 4);
        near(at.thing.top, all[0]!.at.thing.top, `${r.id}: the first thing's top, against Home's`);
        near(at.thing.left, all[0]!.at.thing.left, `${r.id}: the first thing's column, against Home's`);
        expect(at.thing.left, `${r.id}: the first thing stands beside the name`).toBeGreaterThan(size.width * 0.3);
        // ...and the first window ends on something whole: nothing of the page lies across its foot.
        expect(at.cut, `${r.id}: cut by the window's foot`).toEqual([]);
        expect(at.foot, `${r.id}: paper above the window's foot`).toBeGreaterThanOrEqual(8);
      } else {
        // A phone: the name, then the thing's head right under it, in the first window.
        expect(at.thing.head, `${r.id}: the first thing comes under the name`).toBeGreaterThan(at.baseline);
        expect(at.thing.head, `${r.id}: the first thing's head is in the first window`).toBeLessThan(size.height - 100);
        expect(at.thing.top, `${r.id}: the first thing has begun in the first window`).toBeLessThan(size.height - 40);
      }
    }
    expectOne(all);
    // the painting keeps the window: seven to eight tenths of a laptop's, more than half of a phone's
    const share = all[0]!.at.band.height / size.height;
    expect(share).toBeGreaterThan(size.width > 600 ? 0.7 : 0.55);
    expect(share).toBeLessThanOrEqual(0.8);
  });
}

test('each place is named by its <h1>: the header’s own word, and on Home his name', async ({ page }) => {
  for (const r of SIX) {
    await page.goto(r.path);
    const name = await page.locator(`.site-nav a[href='${r.path}']`).getAttribute('data-place');
    await expect(page.locator('main h1')).toHaveText(name!);
    if (r.id !== 'home') await expect(page.locator(`.site-nav a[href='${r.path}'] .site-nav__word`)).toHaveText(name!);
  }
});

test.describe('with nothing allowed to move, and with no script', () => {
  test.describe('reduced motion', () => {
    test.use({ viewport: LAPTOP, reducedMotion: 'reduce' });
    test('the six open in the one format, and a pressed name is simply the next page’s title', async ({ page }) => {
      const all: { id: string; at: Opening }[] = [];
      for (const r of SIX) {
        await page.goto(r.path);
        await fontsReady(page);
        all.push({ id: r.id, at: await opening(page) });
      }
      expectOne(all);
      await page.goto('/about/');
      await settle(page);
      await expect(page.locator('html')).toHaveClass(/controls-ready/);
      await page.locator(".site-nav a[href='/work/']").click();
      await expect(page.locator('main')).toHaveAttribute('data-page', 'work');
      await expect(page.locator('main h1')).toHaveCSS('opacity', '1');
      await expect(page.locator('html')).not.toHaveClass(/is-titling|is-title-fade/);
      expect(await page.locator('.open-ride').count()).toBe(0);
      const work = all.find((o) => o.id === 'work')!.at;
      const now = await opening(page);
      near(now.left, work.left, 'the title’s left edge');
      near(now.baseline, work.baseline, 'the title’s baseline');
    });
  });
  test.describe('no script', () => {
    test.use({ viewport: LAPTOP, javaScriptEnabled: false });
    test('the six open in the one format', async ({ page }) => {
      const all: { id: string; at: Opening }[] = [];
      for (const r of SIX) {
        await page.goto(r.path);
        all.push({ id: r.id, at: await opening(page) });
      }
      expectOne(all);
    });
  });
});

// ------------------------------------------------------------------ the painting moves, by the hand and by a name
interface Ink {
  stats(): { stretch?: number; pending?: boolean };
}

/** The painting live (the QA build's switch), settled, at the page's top. */
async function open(page: Page, path: string, live = true) {
  if (live) await page.addInitScript('window.__inkLive = true;');
  await page.goto(path);
  await settle(page);
  await expect(page.locator('html')).toHaveClass(/controls-ready/);
  if (live)
    await page.waitForFunction(
      () => {
        const ink = (window as unknown as { __ink?: Ink }).__ink;
        return document.documentElement.classList.contains('ink-live') && !!ink && !ink.stats().pending;
      },
      null,
      { timeout: 30_000 },
    );
}

/**
 * A flick across the painting, let go at once: `dx` px in seven moves 8 ms apart by the hand's own clock
 * (support/hand.ts), so a busy machine that delivers them late still reads a flick and not a hand at rest.
 */
async function flick(page: Page, dx: number) {
  const size = page.viewportSize()!;
  const x0 = size.width * (dx < 0 ? 0.7 : 0.3);
  const y0 = size.height * 0.34;
  await page.mouse.move(x0, y0);
  const h = await hand(page);
  await h.press(x0, y0);
  for (let i = 1; i <= 7; i++) {
    await h.move(x0 + (dx * i) / 7, y0, 8 * i);
    await page.waitForTimeout(8);
  }
  await h.lift(x0 + dx, y0, 60);
}

const state = (page: Page) =>
  page.evaluate(() => document.documentElement.className + ' ' + (document.documentElement.dataset.pull ?? ''));
const rested = (page: Page) =>
  expect
    .poll(() => state(page), { timeout: 10_000 })
    .not.toMatch(/is-pulling|is-marking|is-titling|is-title-fade|held|free|arriving|seating/);

/**
 * What stands in the window, as the eye has it: the names in sight (the page's own title, or the names on the
 * scroll while the painting moves), each with its left edge and its top; the painting's box and its waterline;
 * where the band itself has been carried.
 */
interface Sight {
  page: string;
  names: { name: string; left: number; top: number }[];
  band: { top: number; height: number; clip: number; carried: string };
  water: number;
}
const sightNow = (): Sight => {
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const seen = (el: Element) => {
    const cs = getComputedStyle(el);
    const b = el.getBoundingClientRect();
    return (
      cs.visibility === 'visible' && Number(cs.opacity) > 0.01 && b.width > 0 && b.right > 0 && b.left < innerWidth
    );
  };
  const names = [...document.querySelectorAll('main h1.open__name, .open-ride > span')].filter(seen).map((el) => {
    const b = el.getBoundingClientRect();
    return { name: el.textContent ?? '', left: r1(b.left), top: r1(b.top) };
  });
  const anchor = document.querySelector('.band-anchor')!.getBoundingClientRect();
  const band = document.querySelector<HTMLElement>('.band')!;
  return {
    page: document.getElementById('main')?.dataset.page ?? '',
    names,
    band: {
      top: r1(band.getBoundingClientRect().top),
      height: r1(anchor.height),
      clip: r1(document.querySelector('.band__clip')!.getBoundingClientRect().height),
      carried: getComputedStyle(band).translate,
    },
    water: r1(anchor.height * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--band-water'))),
  };
};
const sight = (page: Page) => page.evaluate(sightNow);

/** Every painted frame's sight, from now on (read back with `watched`). */
const watchSight = (page: Page) =>
  page.evaluate((src) => {
    const w = window as unknown as { __sight: Sight[]; __sightNow: () => Sight };
    w.__sightNow = new Function(`return (${src})`)() as () => Sight;
    w.__sight = [];
    const tick = () => {
      w.__sight.push(w.__sightNow());
      requestAnimationFrame(tick);
    };
    tick();
  }, sightNow.toString());
const watched = (page: Page) => page.evaluate(() => (window as unknown as { __sight: Sight[] }).__sight);

/** The picture in a box of the window, as painted, in grey levels a cell (0 to 255), `cell` px a cell. */
async function grey(page: Page, clip: { x: number; y: number; width: number; height: number }, cell = 4) {
  const png = await page.screenshot({ clip, caret: 'hide' });
  return page.evaluate(
    async ([b64, k]) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const w = Math.floor(img.naturalWidth / (k as number));
      const h = Math.floor(img.naturalHeight / (k as number));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      const out: number[] = [];
      for (let i = 0; i < d.length; i += 4) out.push(0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!);
      return { w, h, v: out };
    },
    [png.toString('base64'), cell] as const,
  );
}
type Grey = Awaited<ReturnType<typeof grey>>;

/** The mean difference of two pictures as they stand, cell on cell, with the second moved by (dx, dy) cells. */
function differ(a: Grey, b: Grey, dx = 0, dy = 0) {
  let sum = 0;
  let n = 0;
  for (let y = 8; y < a.h - 8; y++)
    for (let x = 8; x < a.w - 8; x++) {
      sum += Math.abs(a.v[y * a.w + x]! - b.v[(y + dy) * b.w + x + dx]!);
      n++;
    }
  return sum / n;
}
/** How far the second picture stands from the first (cells): the move that explains it best. Not used to line
 *  anything up: it is the number that must be nought. */
function moved(a: Grey, b: Grey) {
  let best = { dx: 0, dy: 0, d: differ(a, b) };
  for (let dy = -8; dy <= 8; dy++)
    for (let dx = -8; dx <= 8; dx++) {
      const d = differ(a, b, dx, dy);
      if (d < best.d - 1e-9) best = { dx, dy, d };
    }
  return best;
}

test.describe('when a page arrives, the painting and the title stand where they stood', () => {
  test.use({ viewport: LAPTOP });
  // (one live painting at a time: a second one on the same GPU makes both late)
  test.describe.configure({ mode: 'default' });

  const pairs = SIX.flatMap((r, i) => [
    ...(SIX[i + 1] ? [[r, SIX[i + 1]!] as const] : []),
    ...(SIX[i - 1] ? [[r, SIX[i - 1]!] as const] : []),
  ]);

  for (const [from, to] of pairs) {
    test(`a pull from ${from.path} to ${to.path}`, async ({ page }) => {
      const east = SIX.indexOf(to) > SIX.indexOf(from);
      // The page is held back a moment, so the scroll has settled on its place before its page is in: the picture
      // just before the page comes is then a picture of the painting at rest, and can be set against the one after.
      // (One wait for all that is asked of the place, from the first asking: a page three seconds late is loaded
      // the ordinary way, which is another thing.)
      let hold: Promise<void> | null = null;
      await page.route(
        (url) => url.searchParams.has('_rsc') && url.pathname === to.path,
        async (route) => {
          hold ??= new Promise((done) => setTimeout(done, 2000));
          await hold;
          await route.continue();
        },
      );
      await open(page, from.path);
      const start = await sight(page);
      await watchSight(page);
      await flick(page, east ? -280 : 280);
      await expect.poll(() => state(page), { timeout: 10_000 }).toMatch(/arriving/);
      await page.waitForTimeout(350); // (the last few pixels of the camera's own way)
      const before = await sight(page);
      expect(before.page, 'the page is not in yet').toBe(from.page);
      const size = page.viewportSize()!;
      // the painting, clear of the header and of the mist at its foot; and the title's own line
      const painting = { x: 0, y: 64, width: size.width, height: Math.round(before.band.height * 0.72) - 64 };
      const titleBox = { x: 0, y: Math.round(before.names[0]!.top) - 6, width: 720, height: 84 };
      const a = await grey(page, painting);
      const aTitle = await grey(page, titleBox, 2);

      await expect(page.locator('main')).toHaveAttribute('data-page', to.page, { timeout: 10_000 });
      await rested(page);
      const after = await sight(page);
      const b = await grey(page, painting);
      const bTitle = await grey(page, titleBox, 2);

      // ---- in px, from the layout: one box, one waterline, the band carried nowhere
      near(after.band.height, before.band.height, 'the painting’s height', 0.5);
      near(after.band.clip, before.band.clip, 'the band’s height', 0.5);
      near(after.band.top, before.band.top, 'the band’s top', 0.5);
      near(after.water, before.water, 'the waterline', 0.5);
      near(after.band.height, start.band.height, 'the painting’s height, against the page left', 0.5);
      // ---- the title: the name that stood on the line before the page came is the page's own title after
      const name = await page.locator(`.site-nav a[href='${to.path}']`).getAttribute('data-place');
      const standing = before.names.find((n) => n.name === name);
      expect(
        standing,
        `the arriving place's name stands before its page is in: ${JSON.stringify(before.names)}`,
      ).toBeTruthy();
      expect(after.names, 'one title after').toHaveLength(1);
      expect(after.names[0]!.name).toBe(name);
      near(after.names[0]!.left, standing!.left, 'the title’s left edge', 1);
      near(after.names[0]!.top, standing!.top, 'the title’s top', 0.5);
      near(after.names[0]!.left, start.names[0]!.left, 'the title’s left edge, against the page left', 1);
      near(after.names[0]!.top, start.names[0]!.top, 'the title’s top, against the page left', 0.5);

      // ---- in px, from the picture itself, nothing lined up: the painting has not moved
      const shift = moved(a, b);
      expect({ dx: shift.dx * 4, dy: shift.dy * 4 }, `the painting moved (px): ${JSON.stringify(shift)}`).toEqual({
        dx: 0,
        dy: 0,
      });
      // (as the frames stand: what is left is the water and the air, which never stop)
      expect(differ(a, b), 'the painting’s change, frame on frame as they stand').toBeLessThan(2.5);
      const title = moved(aTitle, bTitle);
      expect({ dx: title.dx * 2, dy: title.dy * 2 }, `the title moved (px): ${JSON.stringify(title)}`).toEqual({
        dx: 0,
        dy: 0,
      });

      // ---- and all the way: in every painted frame the band has one box, and every name in sight is on one line
      const frames = await watched(page);
      expect(frames.length).toBeGreaterThan(20);
      for (const f of frames) {
        near(f.band.height, start.band.height, 'a frame’s painting height', 0.5);
        near(f.band.top, start.band.top, 'a frame’s band top', 0.5);
        for (const n of f.names) near(n.top, start.names[0]!.top, `a frame’s title line (${n.name})`, 0.5);
      }
      // the name travelled: somewhere on the way it stood well off its place, and the next one came in
      const off = frames.flatMap((f) => f.names).filter((n) => Math.abs(n.left - start.names[0]!.left) > 60);
      expect(
        off.some((n) => n.name === name),
        'the next place’s name came in with the painting',
      ).toBe(true);
    });
  }

  test('a pressed neighbour: the name goes with the painting, and the new page’s title stands on the same line', async ({
    page,
  }) => {
    await open(page, '/work/');
    const start = await sight(page);
    await watchSight(page);
    await page.locator(".site-nav a[href='/writing/']").click();
    await expect(page).toHaveURL(/\/writing\/$/, { timeout: 10_000 });
    await rested(page);
    await expect(page.locator('main h1')).toBeFocused();
    const after = await sight(page);
    near(after.band.height, start.band.height, 'the painting’s height', 0.5);
    near(after.water, start.water, 'the waterline', 0.5);
    expect(after.names).toHaveLength(1);
    expect(after.names[0]!.name).toBe('Journal');
    near(after.names[0]!.left, start.names[0]!.left, 'the title’s left edge', 1);
    near(after.names[0]!.top, start.names[0]!.top, 'the title’s top', 0.5);
    const frames = await watched(page);
    for (const f of frames) {
      near(f.band.height, start.band.height, 'a frame’s painting height', 0.5);
      for (const n of f.names) near(n.top, start.names[0]!.top, `a frame’s title line (${n.name})`, 0.5);
    }
    const names = frames.flatMap((f) => f.names);
    // Work's name left to the west as the painting went east, and Journal's came in from the east
    expect(names.some((n) => n.name === 'Work' && n.left < start.names[0]!.left - 60)).toBe(true);
    expect(names.some((n) => n.name === 'Journal' && n.left > start.names[0]!.left + 60)).toBe(true);
    // (and it ends on its own title: the layer is gone)
    await expect(page.locator('main h1')).toHaveCSS('opacity', '1');
  });

  test('a pressed far name: nothing travels, and the title stands on the same line', async ({ page }) => {
    await open(page, '/');
    const start = await sight(page);
    await watchSight(page);
    await page.locator(".site-nav a[href='/resume/']").click();
    await expect(page).toHaveURL(/\/resume\/$/, { timeout: 10_000 });
    await rested(page);
    const after = await sight(page);
    near(after.band.height, start.band.height, 'the painting’s height', 0.5);
    near(after.water, start.water, 'the waterline', 0.5);
    expect(after.names).toHaveLength(1);
    near(after.names[0]!.left, start.names[0]!.left, 'the title’s left edge', 1);
    near(after.names[0]!.top, start.names[0]!.top, 'the title’s top', 0.5);
    for (const f of await watched(page))
      for (const n of f.names) {
        near(n.top, start.names[0]!.top, `a frame’s title line (${n.name})`, 0.5);
        near(n.left, start.names[0]!.left, `a frame’s title place (${n.name})`, 1.5);
      }
  });
});

test.describe('under the hand', () => {
  test.use({ viewport: LAPTOP });

  test('the name stays with its place: it goes as far as the hand, and nothing else on the page moves', async ({
    page,
  }) => {
    await open(page, '/about/');
    const start = await sight(page);
    const body = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('main .open__ways, main .open + *, main .open-rise')].map((el) => {
          const b = el.getBoundingClientRect();
          return [Math.round(b.left), Math.round(b.top)];
        }),
      );
    const still = await body();
    // The page's first thing stands on the names' line. It does not blink as the hand takes the painting: it goes
    // into the mist with the hand's first tenth of the way, before a name reaches it, and comes back with the hand.
    const thing = () => page.locator('main .open-rise').evaluate((el) => Number(getComputedStyle(el).opacity));
    const x0 = 180;
    const y0 = LAPTOP.height * 0.34;
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x0 + 40, y0, { steps: 2 });
    await page.waitForTimeout(120);
    expect(await thing(), 'the first thing under the hand, 40 px in').toBeGreaterThan(0.85);
    await page.mouse.move(x0 + 110, y0, { steps: 4 });
    await page.waitForTimeout(120);
    const going = await thing();
    expect(going, 'the first thing under the hand, 110 px in').toBeGreaterThan(0.05);
    expect(going).toBeLessThan(0.85);
    await page.mouse.move(x0 + 420, y0, { steps: 16 });
    await page.waitForTimeout(160);
    const first = (await sight(page)).names.find((n) => n.name === 'About')!;
    // (the hand has the paper from its first sideways move, one step of this drag in)
    near(first.left - start.names[0]!.left, 420, 'the name went with the hand', 24);
    await page.mouse.move(x0 + 520, y0, { steps: 5 });
    await page.waitForTimeout(160);
    const held = await sight(page);
    const about = held.names.find((n) => n.name === 'About')!;
    // and from there px for px: a hundred more under the hand is a hundred more for the name
    near(about.left - first.left, 100, 'the name goes as far as the hand', 1.5);
    near(about.top, start.names[0]!.top, 'on its own line', 0.5);
    expect(await body()).toEqual(still);
    expect(await thing(), 'the first thing, with a name on its line').toBe(0);
    // on toward Home: its name comes in from the west while About's is still in the window
    await page.mouse.move(x0 + 1180, y0, { steps: 30 });
    await page.waitForTimeout(160);
    const two = await sight(page);
    expect(two.names.map((n) => n.name).sort()).toEqual(['About', 'Qijin Xu']);
    for (const n of two.names) near(n.top, start.names[0]!.top, `${n.name} on the one line`, 0.5);
    // let go short of half-way back: everything as it was
    await page.mouse.move(x0 + 200, y0, { steps: 30 });
    await page.waitForTimeout(250);
    await page.mouse.up();
    await rested(page);
    await expect(page.locator('main')).toHaveAttribute('data-page', 'about');
    const back = await sight(page);
    expect(back.names).toEqual(start.names);
    await expect(page.locator('main .open-rise')).toHaveCSS('opacity', '1');
    await expect(page.locator('.open-ride')).toBeHidden();
  });
});

test.describe('where the engine does not run', () => {
  test.use({ viewport: { width: 1100, height: 700 } });

  test('a pressed neighbour carries the name with the strip, and nothing runs once it rests', async ({ page }) => {
    // (below 1200 px the painting is its still: every animation frame asked for here is the page's own)
    await page.addInitScript(() => {
      const w = window as unknown as { __frames: number };
      w.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => {
        w.__frames += 1;
        return raf(f);
      };
    });
    await open(page, '/resume/', false);
    const start = await sight(page);
    const link = page.locator(".site-nav a[href='/contact/']");
    await link.hover();
    // (the strip is fetched on the first reach for a name)
    await page.waitForFunction(() => {
      const img = document.querySelector<HTMLImageElement>('.band__transit img');
      return !!img && img.complete && img.naturalWidth > 0;
    });
    await page.waitForTimeout(200);
    await watchSight(page);
    await link.click();
    await expect(page).toHaveURL(/\/contact\/$/, { timeout: 10_000 });
    await rested(page);
    const after = await sight(page);
    expect(after.names).toHaveLength(1);
    expect(after.names[0]!.name).toBe('Contact');
    near(after.names[0]!.left, start.names[0]!.left, 'the title’s left edge', 1);
    near(after.names[0]!.top, start.names[0]!.top, 'the title’s top', 0.5);
    near(after.band.height, start.band.height, 'the painting’s height', 0.5);
    const names = (await watched(page)).flatMap((f) => f.names);
    expect(names.some((n) => n.name === 'Contact' && n.left > start.names[0]!.left + 60)).toBe(true);
    // nothing runs when nothing moves (the watcher above is the test's own: stop it first)
    await page.evaluate(() => {
      (window as unknown as { __sightNow: () => unknown }).__sightNow = () => {
        throw new Error('stop');
      };
    });
    await page.waitForTimeout(900);
    const frames = () => page.evaluate(() => (window as unknown as { __frames: number }).__frames);
    const idle = await frames();
    await page.waitForTimeout(700);
    expect(await frames()).toBe(idle);
    // (what is left is the page's own reading, on the scroll's clock: nothing on the document's)
    expect(
      await page.evaluate(() => document.getAnimations().filter((a) => a.timeline === document.timeline).length),
    ).toBe(0);
  });
});
