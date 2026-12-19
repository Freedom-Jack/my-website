import { expect, test, type Page } from '@playwright/test';
import { hand } from './support/hand';
import { ROUTES, settle } from './support/pages';

/**
 * THE PULL (features/navigation/pull.ts): at a page's top the painting can be taken in the hand and pulled
 * sideways. It stays under the hand, carries on when let go, settles on one of the six places and stops, and that
 * place's page arrives. The law itself is tests/unit/scroll-law.test.ts; here, the hand on the real page.
 */
const SIX = ROUTES.filter((r) => ['home', 'about', 'work', 'writing', 'resume', 'contact'].includes(r.id));
const LAPTOP = { width: 1512, height: 777 };

interface Ink {
  stats(): { stretch?: number; pending?: boolean };
}
const inkOf = (page: Page) =>
  page.evaluate(() => {
    const ink = (window as unknown as { __ink?: Ink }).__ink;
    return ink ? Number(ink.stats().stretch) : null;
  });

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

/** A mouse drag across the painting: `dx` px in `steps` moves, `ms` apart. Leaves the button down. */
async function drag(page: Page, dx: number, { steps = 12, ms = 16, x = 0.55, y = 0.34, dy = 0 } = {}) {
  const size = page.viewportSize()!;
  const x0 = size.width * x;
  const y0 = size.height * y;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + (dx * i) / steps, y0 + (dy * i) / steps);
    await page.waitForTimeout(ms);
  }
}
/**
 * A flick across the painting, let go at once: `dx` px in six moves 8 ms apart by the hand's own clock
 * (support/hand.ts), so a busy machine that delivers them late still gives the law this flick.
 */
async function flick(page: Page, dx: number, { x = 0.55, y = 0.34 } = {}) {
  const size = page.viewportSize()!;
  const x0 = size.width * x;
  const y0 = size.height * y;
  await page.mouse.move(x0, y0);
  const h = await hand(page);
  await h.press(x0, y0);
  for (let i = 1; i <= 6; i++) {
    await h.move(x0 + (dx * i) / 6, y0, 8 * i);
    await page.waitForTimeout(8);
  }
  await h.lift(x0 + dx, y0, 52);
}
const rested = (page: Page) =>
  expect
    .poll(
      () => page.evaluate(() => document.documentElement.className + (document.documentElement.dataset.pull ?? '')),
      {
        timeout: 8000,
      },
    )
    .not.toMatch(/is-pulling|is-marking|held|free|arriving|seating/);

/** How far the header's stroke stands from one name toward the next (0 under `from`, 1 under `to`). */
const strokeShare = (page: Page, from: string, to: string) =>
  page.evaluate(
    ([a, b]) => {
      const mid = (el: Element | null) => {
        const r = el!.getBoundingClientRect();
        return r.left + r.width / 2;
      };
      const at = mid(document.querySelector('.site-nav__mark'));
      const x = mid(document.querySelector(`.site-nav a[href='${a}']`));
      return (at - x) / (mid(document.querySelector(`.site-nav a[href='${b}']`)) - x);
    },
    [from, to],
  );

/** A pressed name, all the way to its page. */
async function press(page: Page, path: string) {
  await page.locator(`.site-nav a[href='${path}']`).click();
  await expect(page).toHaveURL(new RegExp(`${path}$`), { timeout: 10_000 });
  await rested(page);
}

test.describe('the painting in the hand, on a laptop with the engine live', () => {
  test.use({ viewport: LAPTOP });

  for (const route of SIX) {
    test(`${route.path}: it follows the hand, and a pull short of half-way comes back`, async ({ page }) => {
      await open(page, route.path);
      const at = (await inkOf(page))!;
      const east = route.id !== 'contact';
      await drag(page, east ? -300 : 300, { ms: 30 });
      await page.waitForTimeout(250);
      // In the hand: the camera has left the place by the hand's own length, the stroke has left the name, the
      // page's words have gone a little into the mist, and the address has not changed.
      const held = (await inkOf(page))!;
      expect(Math.abs(held - at)).toBeGreaterThan(0.1);
      expect(Math.abs(held - at)).toBeLessThan(0.45);
      expect(Math.sign(held - at)).toBe(east ? 1 : -1);
      await expect(page.locator('html')).toHaveClass(/is-pulling/);
      await expect(page.locator('.site-nav__mark')).toBeVisible();
      expect(Number(await page.locator('main > .folio').evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(
        0.9,
      );
      await page.mouse.up();
      await rested(page);
      expect(await inkOf(page)).toBe(at);
      await expect(page).toHaveURL(new RegExp(`${route.path}$`));
      await expect(page.locator('main > .folio')).toHaveCSS('opacity', '1');
      await expect(page.locator(`.site-nav a[href='${route.path}']`)).toHaveAttribute('aria-current', 'page');
    });
  }

  test('the painted point under the pointer stays under it', async ({ page }) => {
    await open(page, '/about/');
    const before = await page.evaluate(() => {
      const ink = (
        window as unknown as { __ink: { stats(): { stage: { framing: { worldLeft: number; scale: number } } } } }
      ).__ink;
      return ink.stats().stage.framing;
    });
    await drag(page, -240, { ms: 30 });
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => {
      const ink = (
        window as unknown as { __ink: { stats(): { stage: { framing: { worldLeft: number; scale: number } } } } }
      ).__ink;
      return ink.stats().stage.framing;
    });
    // The hand has the paper from its first sideways move (20 px here), and from there the painting has gone
    // exactly as far as the pointer. (The stats round the world to a thousandth of a place: a pixel and a half.)
    expect(Math.abs((after.worldLeft - before.worldLeft) * after.scale - 220)).toBeLessThan(4);
    await page.mouse.up();
    await rested(page);
  });

  test('a flick brings the next place and its page: address, title, focus; Back returns, the painting with it', async ({
    page,
  }) => {
    await open(page, '/');
    await page.evaluate(() => ((window as unknown as { __kept?: boolean }).__kept = true));
    await flick(page, -240);
    await expect(page).toHaveURL(/\/about\/$/, { timeout: 10_000 });
    await rested(page);
    const about = ROUTES.find((r) => r.id === 'about')!;
    await expect(page).toHaveTitle(about.title);
    await expect(page.locator('main')).toHaveAttribute('data-page', 'about');
    await expect(page.locator('main h1')).toBeFocused();
    await expect(page.locator(".site-nav a[href='/about/']")).toHaveAttribute('aria-current', 'page');
    expect(await inkOf(page)).toBe(1);
    // (the page changed in place, not by a load)
    expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('main')).toHaveAttribute('data-page', 'home');
    await expect.poll(() => inkOf(page), { timeout: 8000 }).toBe(0);
    await rested(page);
  });

  test('flick by flick the hand passes every place to the ferry, where the scroll ends', async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, '/');
    for (const route of SIX.slice(1)) {
      // (a real flick: a hand's width, quickly. Work and the Journal lie furthest apart on the scroll.)
      await flick(page, -300);
      await expect(page).toHaveURL(new RegExp(`${route.path}$`), { timeout: 10_000 });
      await rested(page);
      await expect(page.locator('main')).toHaveAttribute('data-page', route.page);
    }
    // At the last place a pull east gives a little and comes back.
    await drag(page, -500, { ms: 20 });
    await page.waitForTimeout(150);
    const held = (await inkOf(page))!;
    expect(held).toBeGreaterThan(5);
    expect(held).toBeLessThan(5.13);
    await page.mouse.up();
    await rested(page);
    expect(await inkOf(page)).toBe(5);
    await expect(page).toHaveURL(/\/contact\/$/);
  });

  test('at Home a pull west gives a little onto blank paper and comes back', async ({ page }) => {
    await open(page, '/');
    await drag(page, 600, { ms: 20, x: 0.3 });
    await page.waitForTimeout(150);
    const give = await page.locator('.band').evaluate((el) => parseFloat((el as HTMLElement).style.translate));
    expect(give).toBeGreaterThan(20);
    expect(give).toBeLessThan(0.13 * LAPTOP.width);
    expect(await inkOf(page)).toBe(0);
    await page.mouse.up();
    await rested(page);
    expect(await page.locator('.band').evaluate((el) => (el as HTMLElement).style.translate)).toBe('');
    await expect(page).toHaveURL(/\/$/);
  });

  test('the hand is never taken: a press, an up-and-down move and a scrolled page pull nothing', async ({ page }) => {
    await open(page, '/work/');
    // a press without a move
    await page.mouse.move(700, 250);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.locator('html')).not.toHaveClass(/is-pulling/);
    // a move down the painting
    await drag(page, 8, { dy: 220 });
    await expect(page.locator('html')).not.toHaveClass(/is-pulling/);
    await page.mouse.up();
    // the wheel scrolls the page from the painting
    await page.mouse.move(700, 250);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    // read part of the way down, the painting is the page's ground and is not taken
    await drag(page, -300, { y: 0.1 });
    await expect(page.locator('html')).not.toHaveClass(/is-pulling/);
    await page.mouse.up();
    expect(await inkOf(page)).toBe(2);
    await expect(page).toHaveURL(/\/work\/$/);
  });

  test('a pressed name still travels, and the stroke goes with it', async ({ page }) => {
    await open(page, '/work/');
    await page.locator(".site-nav a[href='/writing/']").click();
    await expect(page.locator('html')).toHaveClass(/is-marking/);
    await expect(page).toHaveURL(/\/writing\/$/, { timeout: 10_000 });
    await rested(page);
    await expect.poll(() => inkOf(page), { timeout: 8000 }).toBe(3);
    await expect(page.locator(".site-nav a[href='/writing/']")).toHaveAttribute('aria-current', 'page');
  });

  test('after a far name and then another, the stroke goes with the hand from the page it came to', async ({
    page,
  }) => {
    await open(page, '/');
    await press(page, '/contact/');
    await press(page, '/work/');
    await expect.poll(() => inkOf(page), { timeout: 8000 }).toBe(2);
    await drag(page, -300, { ms: 30 });
    await page.waitForTimeout(250);
    const share = await strokeShare(page, '/work/', '/writing/');
    expect(share, 'the stroke stayed under the name while the painting moved').toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.6);
    await page.mouse.up();
    await rested(page);
  });

  test('after Pause motion, a name and Resume motion, the stroke goes with the hand', async ({ page }) => {
    await open(page, '/');
    await press(page, '/contact/');
    const toggle = page.locator('.tail button.still-toggle');
    await toggle.click();
    await expect(page.locator('html')).toHaveClass(/is-still/);
    await press(page, '/work/');
    await toggle.click();
    await expect(page.locator('html')).not.toHaveClass(/is-still/);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect.poll(() => inkOf(page), { timeout: 8000 }).toBe(2);
    await drag(page, -300, { ms: 30 });
    await page.waitForTimeout(250);
    await expect(page.locator('html')).toHaveClass(/is-pulling/);
    const share = await strokeShare(page, '/work/', '/writing/');
    expect(share, 'the stroke stood under another name while the painting moved').toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.6);
    await page.mouse.up();
    await rested(page);
  });

  test('nothing is left running once it has settled', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __frames: number };
      w.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) => {
        w.__frames++;
        return raf(fn);
      };
    });
    await open(page, '/resume/');
    const frames = async () => {
      await page.waitForTimeout(1500);
      const a = await page.evaluate(() => (window as unknown as { __frames: number }).__frames);
      await page.waitForTimeout(1000);
      return (await page.evaluate(() => (window as unknown as { __frames: number }).__frames)) - a;
    };
    const before = await frames();
    await drag(page, -260, { ms: 20 });
    await page.mouse.up();
    await rested(page);
    await page.mouse.move(700, 600);
    // (the painting's own small life may ask for a frame now and then, as it did before the pull: no more than that)
    expect(await frames()).toBeLessThanOrEqual(before + 2);
  });
});

test.describe('where nothing may move', () => {
  test.use({ viewport: LAPTOP });

  test('reduced motion: the painting is not taken, and the names do everything', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/', false);
    await expect(page.locator('.band-grip')).toBeHidden();
    await drag(page, -400);
    await page.mouse.up();
    await expect(page.locator('html')).not.toHaveClass(/is-pulling|is-marking/);
    await expect(page).toHaveURL(/\/$/);
    await page.locator(".site-nav a[href='/about/']").click();
    await expect(page).toHaveURL(/\/about\/$/, { timeout: 10_000 });
    await expect(page.locator('html')).not.toHaveClass(/is-marking/);
    await expect(page.locator(".site-nav a[href='/about/']")).toHaveAttribute('aria-current', 'page');
  });

  test('Pause motion: the same', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ink:still', '1'));
    await open(page, '/work/', false);
    await expect(page.locator('html')).toHaveClass(/is-still/);
    await expect(page.locator('.band-grip')).toBeHidden();
    await drag(page, -400);
    await page.mouse.up();
    await expect(page.locator('html')).not.toHaveClass(/is-pulling/);
    await expect(page).toHaveURL(/\/work\/$/);
  });
});

for (const size of [
  { width: 390, height: 844 },
  { width: 320, height: 690 },
]) {
  test.describe(`by touch on a phone, ${size.width} × ${size.height}`, () => {
    test.use({ viewport: size, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

    /** One finger across the painting, through the browser's own touch pipeline. */
    async function swipe(page: Page, dx: number, dy = 0, { steps = 8, ms = 16, lift = true } = {}) {
      const cdp = await page.context().newCDPSession(page);
      const x0 = size.width * (dx < 0 ? 0.8 : 0.2);
      const y0 = size.height * 0.4;
      const send = (type: string, x: number, y: number) =>
        cdp.send('Input.dispatchTouchEvent', {
          type: type as 'touchStart',
          touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
        });
      await send('touchStart', x0, y0);
      for (let i = 1; i <= steps; i++) {
        await send('touchMove', x0 + (dx * i) / steps, y0 + (dy * i) / steps);
        await page.waitForTimeout(ms);
      }
      if (lift) await send('touchEnd', 0, 0);
      return () => send('touchEnd', 0, 0);
    }
    /** The strip a pull is laid on has come (it is asked for after the first screen). */
    const strip = (page: Page) =>
      expect
        .poll(
          () =>
            page.evaluate(() => {
              const img = document.querySelector<HTMLImageElement>('.band__transit img');
              return !!img && img.complete && img.naturalWidth > 0;
            }),
          { timeout: 15_000 },
        )
        .toBe(true);

    test('a swipe across the painting brings the next place, the strip under the finger; back again the other way', async ({
      page,
    }) => {
      await open(page, '/', false);
      await strip(page);
      const lift = await swipe(page, -150, 0, { lift: false });
      await page.waitForTimeout(120);
      // under the finger: the strip is laid where the hand has it, the page's own still riding with it
      await expect(page.locator('.band__transit')).toHaveClass(/is-held/);
      expect(await page.locator('.band__transit').evaluate((el) => (el as HTMLElement).style.transform)).toMatch(
        /translate3d\(-\d/,
      );
      await expect(page.locator('.site-nav__mark')).toBeVisible();
      await lift();
      await rested(page);
      await expect(page).toHaveURL(/\/$/); // (a slow pull of 150 px is short of half-way)
      await swipe(page, -170, 0, { steps: 5, ms: 10 });
      await expect(page).toHaveURL(/\/about\/$/, { timeout: 10_000 });
      await rested(page);
      await expect(page.locator('main')).toHaveAttribute('data-page', 'about');
      await expect(page.locator('.band__still:not(.is-waiting)')).toHaveAttribute('data-page', 'about');
      await expect(page.locator('.band__transit')).not.toHaveClass(/is-held/);
      await strip(page);
      await swipe(page, 170, 0, { steps: 5, ms: 10 });
      await expect(page).toHaveURL(/\/$/, { timeout: 10_000 });
      await rested(page);
      // nothing crosses the window's edge
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
    });

    test('a finger moving down the painting scrolls the page', async ({ page }) => {
      await open(page, '/work/', false);
      await strip(page);
      await swipe(page, 6, -260, { steps: 10 });
      await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).toBeGreaterThan(80);
      await expect(page.locator('html')).not.toHaveClass(/is-pulling/);
      await expect(page).toHaveURL(/\/work\/$/);
    });
  });
}
