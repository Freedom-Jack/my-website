import { expect, test, type Page } from '@playwright/test';
import { work } from '../../content/pages/work';
import { selection } from '../../content/projects/selection';
import { hand } from './support/hand';
import { settle } from './support/pages';

/**
 * THE MOORINGS (features/projects/Moorings.tsx): Work's open projects along the river, which is the painting's
 * own. Every project is named in one column on the paper, one is open beside it as a leaf, and the header's stroke
 * lies under the open one. The stroke is pulled along the names by hand, sent by a press or a key, and rests
 * exactly at a name; the painting rides along the town's waterfront with it, to that project's own view. The
 * views and the law are tests/unit/river.test.ts and scroll-law.test.ts; here, the hand on the real page.
 */
const REPOS = Object.keys(selection.projects);
const river = (page: Page) => page.getByRole('navigation', { name: work.intro, exact: true });
const names = (page: Page) => river(page).locator('a');
const leaf = (page: Page, repo: string) => page.locator(`#leaf-${repo}`);

/** The ride on show: where the painting's still stands sideways (CSS px), the share of the reach the page asks
 *  for, and how much of it the navigation keeps. */
const ridden = (page: Page) =>
  page.evaluate(() => {
    const band = document.querySelector<HTMLElement>('.band')!;
    const still = document.querySelector<HTMLElement>('.band__still:not(.is-waiting)')!;
    const keep = band.style.getPropertyValue('--ride-keep');
    return {
      x: Math.round((parseFloat(getComputedStyle(still).translate) || 0) * 10) / 10,
      at: Number(band.style.getPropertyValue('--ride-at')) || 0,
      keep: keep === '' ? 1 : Number(keep),
    };
  });
/** One stretch of the scroll here (CSS px). */
const stretch = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;width:var(--band-scale)';
    document.querySelector('.band')!.append(probe);
    const width = probe.offsetWidth;
    probe.remove();
    return width;
  });

/** Which project is open, by the leaf in sight and by the name that carries the stroke. */
const opened = (page: Page) =>
  page.evaluate(() => {
    const seen = [...document.querySelectorAll<HTMLElement>('#open > article')].filter(
      (el) => getComputedStyle(el).visibility === 'visible',
    );
    const current = document.querySelectorAll<HTMLAnchorElement>('nav a[href^="#row-"][aria-current]');
    return {
      leaves: seen.map((el) => el.id.replace('leaf-', '')),
      named: [...current].map((a) => a.hash.replace('#row-', '')),
      moving: !!document.querySelector('nav[data-moving]'),
    };
  });

async function read(page: Page, path = '/work/') {
  await page.goto(path);
  await settle(page);
  await expect(page.locator('html')).toHaveClass(/controls-ready/);
  await expect(page.locator('#open')).toHaveAttribute('data-live', '');
  // (the painting has sunk into the paper: the page's title stands under the header)
  await page.evaluate(() => {
    const title = document.querySelector('#work-title')!;
    scrollTo({ top: title.getBoundingClientRect().top + scrollY - 60, behavior: 'instant' });
  });
}

/** Take the names' column beside a name and pull it `dy` px down the page, leaving the button down. */
async function pull(page: Page, dy: number, { steps = 12, ms = 16, at = 0.2 } = {}) {
  const box = (await river(page).boundingBox())!;
  const x = box.x + box.width * 0.82;
  const y = box.y + box.height * at;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x, y + (dy * i) / steps);
    await page.waitForTimeout(ms);
  }
}

/**
 * A quick flick of the names' column, let go at once: `dy` px in four moves 8 ms apart by the hand's own clock
 * (support/hand.ts), so a busy machine that delivers them late still reads a flick and not a hand at rest.
 */
async function flick(page: Page, dy: number, at = 0.2) {
  const box = (await river(page).boundingBox())!;
  const x = box.x + box.width * 0.82;
  const y = box.y + box.height * at;
  await page.mouse.move(x, y);
  const h = await hand(page);
  await h.press(x, y);
  for (let i = 1; i <= 4; i++) {
    await h.move(x, y + (dy * i) / 4, 8 * i);
    await page.waitForTimeout(8);
  }
  await h.lift(x, y + dy, 36);
}

/** From one name to the next (CSS px): what a pull is measured in. */
const pitch = (page: Page) =>
  page.evaluate(() => {
    const [a, b] = [...document.querySelectorAll('nav[aria-label="Projects"] a')].map(
      (el) => el.getBoundingClientRect().top,
    );
    return b! - a!;
  });

const rested = async (page: Page, repo: string) => {
  await expect.poll(() => opened(page), { timeout: 5000 }).toEqual({ leaves: [repo], named: [repo], moving: false });
};

for (const size of [
  { width: 1512, height: 777 },
  { width: 1440, height: 900 },
]) {
  test.describe(`${size.width} × ${size.height}`, () => {
    test.use({ viewport: size });

    test('every project is named beside the leaf, one is open, and the whole object stands in one window', async ({
      page,
    }) => {
      await read(page);
      await expect(names(page)).toHaveCount(REPOS.length);
      for (const [i, repo] of REPOS.entries()) await expect(names(page).nth(i)).toHaveAttribute('href', `#row-${repo}`);
      await rested(page, REPOS[0]!);
      // (the object is the page's first thing: the names stand under the page's title and the leaf begins on the
      // title's own line. Read with the title under the header, the whole of it is in the window)
      const title = (await page.locator('#work-title').boundingBox())!;
      expect(title.y).toBeGreaterThanOrEqual(0);
      expect(title.y + title.height).toBeLessThanOrEqual(size.height);
      const boxes = await page.evaluate(() => {
        const box = (sel: string) => {
          const r = document.querySelector(sel)!.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        };
        return {
          header: box('.site-header').bottom,
          river: box('nav[aria-label="Projects"]'),
          leaf: box('#open'),
          wide: document.documentElement.scrollWidth,
        };
      });
      expect(boxes.wide).toBe(size.width);
      for (const part of [boxes.river, boxes.leaf]) {
        expect(part.top).toBeGreaterThanOrEqual(boxes.header);
        expect(part.bottom).toBeLessThanOrEqual(size.height);
        expect(part.left).toBeGreaterThanOrEqual(0);
        expect(part.right).toBeLessThanOrEqual(size.width);
      }
      // The names stand beside the leaf, under the title, each a row of its own for the pointer (a finger's
      // row is 44 px: features/projects/moorings.module.css, pointer: coarse).
      expect(boxes.river.right).toBeLessThanOrEqual(boxes.leaf.left);
      expect(boxes.river.top).toBeGreaterThanOrEqual(title.y + title.height - 24);
      expect(Math.abs(boxes.leaf.top - title.y)).toBeLessThanOrEqual(4);
      for (const name of await names(page).all()) {
        const b = (await name.boundingBox())!;
        expect(b.y).toBeGreaterThanOrEqual(boxes.river.top);
        expect(b.y + b.height).toBeLessThanOrEqual(boxes.river.bottom);
        expect(b.height).toBeGreaterThanOrEqual(28);
      }
      // And at the page's top, the painting over it: the title, every name and the open leaf's head (its name,
      // its line and its ways) are in the first window, nothing of them under its foot.
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      const first = await page.evaluate(() => {
        const foot = (sel: string) =>
          Math.max(...[...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect().bottom));
        return {
          title: foot('#work-title'),
          names: foot('nav[aria-label="Projects"] a'),
          head: foot('#open > article[data-open] :is(h2, .handles)'),
        };
      });
      for (const [what, y] of Object.entries(first))
        expect(y, `${what} in the first window`).toBeLessThanOrEqual(size.height);
    });
  });
}

test.describe('the hand on the names', () => {
  test.use({ viewport: { width: 1512, height: 777 } });

  test('a pull moves the stroke and the painting with the hand, lets the leaf go into the mist, and settles at a name', async ({
    page,
  }) => {
    await read(page);
    const before = await page.evaluate(() => scrollY);
    const home = await ridden(page);
    expect(home).toMatchObject({ at: 0, keep: 1 });
    const u = await pitch(page);
    await pull(page, 0.4 * u);
    // In the hand: the one travelling stroke stands in for the name's own, part of the way to the next name.
    const held = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Projects"]')!;
      const boat = nav.querySelector<HTMLElement>(':scope > span')!;
      const first = nav.querySelectorAll('a > span:first-child');
      const y = boat.getBoundingClientRect().top;
      return {
        moving: nav.hasAttribute('data-moving'),
        held: nav.hasAttribute('data-held'),
        seen: getComputedStyle(boat).visibility,
        own: getComputedStyle(nav.querySelector('a[aria-current] > span:first-child')!, '::after').visibility,
        between: y > first[0]!.getBoundingClientRect().bottom && y < first[1]!.getBoundingClientRect().bottom,
        mist: Number(document.querySelector<HTMLElement>('#open')!.style.opacity),
      };
    });
    expect(held).toMatchObject({ moving: true, held: true, seen: 'visible', own: 'hidden', between: true });
    expect(held.mist).toBeLessThan(1);
    expect(held.mist).toBeGreaterThan(0.2);
    // The painting is in the hand with it: part of the way to the next project's view, further east.
    const riding = await ridden(page);
    expect(riding.at).toBeGreaterThan(0.04);
    expect(riding.at).toBeLessThan(0.3);
    expect(riding.x).toBeLessThan(home.x - 10);
    // Let go before half-way, the hand at rest: stroke and painting come back.
    await page.waitForTimeout(140);
    await page.mouse.up();
    await rested(page, REPOS[0]!);
    expect(await ridden(page)).toEqual(home);
    // A longer pull settles at the next mooring; its leaf is open and its drawing inks itself in once.
    await pull(page, 1.1 * u);
    await page.waitForTimeout(140);
    await page.mouse.up();
    await rested(page, REPOS[1]!);
    await expect(page).toHaveURL(new RegExp(`#row-${REPOS[1]}$`));
    await expect(leaf(page, REPOS[1]!).locator('figure img')).toHaveAttribute('src', /^data:image\/svg\+xml/);
    await expect(page.locator('#open')).not.toHaveAttribute('style', /opacity/);
    expect((await ridden(page)).x).toBeLessThan(riding.x);
    // A quick flick goes one name on, and no further.
    await flick(page, 0.46 * u);
    await rested(page, REPOS[2]!);
    // Past the last name the column gives a little and brings the stroke back.
    await pull(page, 3.8 * u, { at: 0.1 });
    await page.mouse.up();
    await rested(page, REPOS.at(-1)!);
    // A pull on the paper swallows nothing: the next press may come from the keyboard.
    await names(page).nth(0).focus();
    await page.keyboard.press('Enter');
    await rested(page, REPOS[0]!);
    // The page itself never moved, and a wheel over the names still scrolls it.
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await page.mouse.wheel(0, 240);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
  });

  test('a press on a name, a press beside one and the arrow keys send the stroke along the names', async ({ page }) => {
    await read(page);
    await names(page).nth(3).click();
    await rested(page, REPOS[3]!);
    await expect(names(page).nth(3)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await rested(page, REPOS[2]!);
    await expect(names(page).nth(2)).toBeFocused();
    await page.keyboard.press('Home');
    await rested(page, REPOS[0]!);
    await page.keyboard.press('ArrowUp');
    await rested(page, REPOS[0]!);
    await page.keyboard.press('End');
    await rested(page, REPOS.at(-1)!);
    // The paper beside the second name.
    const second = (await names(page).nth(1).boundingBox())!;
    const box = (await river(page).boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.86, second.y + second.height / 2);
    await rested(page, REPOS[1]!);
    // The leaf's own controls are the reader's: its labels explain the drawing, its text can be selected.
    const open = leaf(page, REPOS[1]!);
    await expect(open.getByRole('link', { name: /^Repository/ })).toBeVisible();
    const key = open.getByRole('toolbar').getByRole('button').first();
    await key.click();
    await expect(key).toHaveAttribute('aria-pressed', 'true');
    await rested(page, REPOS[1]!);
  });

  test('each project has its own view of the town, and the painting rests there with the stroke', async ({ page }) => {
    await read(page);
    const home = await ridden(page);
    expect(home).toMatchObject({ at: 0, keep: 1 });
    const views = [home.x];
    for (let i = 1; i < REPOS.length; i++) {
      await names(page).nth(i).click();
      await rested(page, REPOS[i]!);
      views.push((await ridden(page)).x);
    }
    // Each next view lies the same step further east along the waterfront, and the last is still in the town.
    const step = views[0]! - views[1]!;
    expect(step).toBeGreaterThan(40);
    for (let i = 1; i < views.length; i++) expect(Math.abs(views[i - 1]! - views[i]! - step)).toBeLessThan(1);
    expect(views[0]! - views.at(-1)!).toBeLessThan((await stretch(page)) * 0.3);
    // It rests: the view is the same a moment later, and back at the first project it is the place's own.
    const there = await ridden(page);
    await page.waitForTimeout(300);
    expect(await ridden(page)).toEqual(there);
    await names(page).nth(0).click();
    await rested(page, REPOS[0]!);
    expect(await ridden(page)).toEqual(home);
    // At the page's top, where the painting stands tall, the same ride.
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await names(page)
      .nth(1)
      .evaluate((a: HTMLAnchorElement) => a.click());
    await rested(page, REPOS[1]!);
    expect((await ridden(page)).x).toBe(views[1]);
  });

  test('an address that names a project opens it on its own view, from outside and from the page itself', async ({
    page,
  }) => {
    const repo = REPOS[2]!;
    await read(page, `/work/#row-${repo}`);
    await rested(page, repo);
    await expect(leaf(page, repo).locator('figure img')).toHaveAttribute('src', /figure\.still\.svg/);
    await expect.poll(async () => (await ridden(page)).at, { timeout: 3000 }).toBeCloseTo(2 / 3, 3);
    // (as an answer's link does it: the same address, another project)
    await page.evaluate((to) => {
      location.hash = `#row-${to}`;
    }, REPOS[0]!);
    await rested(page, REPOS[0]!);
    await expect.poll(async () => (await ridden(page)).at, { timeout: 3000 }).toBe(0);
  });

  test('nothing runs once the stroke has settled', async ({ page }) => {
    // (below 1200 px the painting is its still: every animation frame asked for here is this object's)
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.addInitScript(() => {
      const w = window as unknown as { __frames: number };
      w.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => {
        w.__frames += 1;
        return raf(f);
      };
    });
    await read(page);
    await page.waitForTimeout(600);
    const frames = () => page.evaluate(() => (window as unknown as { __frames: number }).__frames);
    const idle = await frames();
    await page.waitForTimeout(500);
    expect(await frames()).toBe(idle);
    await pull(page, 0.9 * (await pitch(page)));
    await page.waitForTimeout(140);
    await page.mouse.up();
    await rested(page, REPOS[1]!);
    expect(await frames()).toBeGreaterThan(idle);
    await page.waitForTimeout(300);
    const after = await frames();
    await page.waitForTimeout(600);
    expect(await frames()).toBe(after);
  });
});

test.describe('motion off', () => {
  test.use({ viewport: { width: 1512, height: 777 }, reducedMotion: 'reduce' });

  test('nothing is pulled, the names do everything, the leaf changes at once and the painting stays', async ({
    page,
  }) => {
    await read(page);
    const home = (await ridden(page)).x;
    await pull(page, 200);
    expect(await opened(page)).toEqual({ leaves: [REPOS[0]], named: [REPOS[0]], moving: false });
    await page.mouse.up();
    await names(page).nth(2).click();
    expect(await opened(page)).toEqual({ leaves: [REPOS[2]], named: [REPOS[2]], moving: false });
    await expect(leaf(page, REPOS[2]!).locator('figure img')).toHaveAttribute('src', /figure\.still\.svg/);
    await page.keyboard.press('ArrowDown');
    expect(await opened(page)).toEqual({ leaves: [REPOS[3]], named: [REPOS[3]], moving: false });
    // The painting is where the page puts it, whichever project is open.
    expect((await ridden(page)).x).toBe(home);
  });
});

test.describe('the ride and the way to the other places', () => {
  test.use({ viewport: { width: 1512, height: 777 } });

  /** Every frame from here on: the page on show, the pull's state, and how much of the open view is on show. */
  const watch = (page: Page) =>
    page.evaluate(() => {
      const w = window as unknown as { __ride: { page: string; pull: string; share: number }[] };
      w.__ride = [];
      const band = document.querySelector<HTMLElement>('.band')!;
      const tick = () => {
        const keep = band.style.getPropertyValue('--ride-keep');
        w.__ride.push({
          page: document.getElementById('main')?.dataset.page ?? '',
          pull: document.documentElement.dataset.pull ?? '',
          share: (Number(band.style.getPropertyValue('--ride-at')) || 0) * (keep === '' ? 1 : Number(keep)),
        });
        requestAnimationFrame(tick);
      };
      tick();
    });
  const watched = (page: Page) =>
    page.evaluate(() => (window as unknown as { __ride: { page: string; pull: string; share: number }[] }).__ride);
  const quiet = (page: Page) =>
    expect
      .poll(
        () => page.evaluate(() => document.documentElement.className + (document.documentElement.dataset.pull ?? '')),
        { timeout: 8000 },
      )
      .not.toMatch(/is-pulling|is-marking|held|free|arriving|seating/);

  async function atTop(page: Page, project: number) {
    await page.goto('/work/');
    await settle(page);
    await expect(page.locator('html')).toHaveClass(/controls-ready/);
    await expect(page.locator('#open')).toHaveAttribute('data-live', '');
    await names(page)
      .nth(project)
      .evaluate((a: HTMLAnchorElement) => a.click());
    await rested(page, REPOS[project]!);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }

  for (const [to, dx] of [
    ['writing', -260],
    ['about', 260],
  ] as const) {
    test(`a pull of the painting from an open view goes to ${to} without a jump`, async ({ page }) => {
      await atTop(page, REPOS.length - 1);
      const open = await ridden(page);
      expect(open.at).toBeCloseTo(1, 3);
      await watch(page);
      // In the hand the whole view is kept: the painting is pulled from where it stands.
      const size = page.viewportSize()!;
      // (a flick by the hand's own clock, support/hand.ts: the checks made while it is held take no time from it)
      const x0 = size.width * 0.55;
      const y0 = size.height * 0.34;
      await page.mouse.move(x0, y0);
      const h = await hand(page);
      await h.press(x0, y0);
      for (let i = 1; i <= 6; i++) {
        await h.move(x0 + (dx * i) / 6, y0, 8 * i);
        await page.waitForTimeout(8);
      }
      await expect(page.locator('html')).toHaveClass(/is-pulling/);
      expect(await ridden(page)).toMatchObject({ at: open.at, keep: 1 });
      await h.lift(x0 + dx, y0, 52);
      await expect(page.locator(`main[data-page='${to}']`)).toBeVisible({ timeout: 10_000 });
      await quiet(page);
      const frames = await watched(page);
      // Let go, the view is given up as the scroll runs to the next place, never taken back...
      const free = frames.findIndex((f) => f.pull === 'free');
      expect(free).toBeGreaterThan(0);
      for (const f of frames.slice(0, free)) expect(f.share).toBeCloseTo(open.at, 3);
      for (let i = free + 1; i < frames.length; i++) expect(frames[i]!.share).toBeLessThanOrEqual(frames[i - 1]!.share);
      // ...so that nothing of it is left when that place's page arrives: the painting has nowhere to jump from.
      const arrived = frames.find((f) => f.page === to)!;
      expect(arrived.share).toBeLessThan(0.005);
      expect(await ridden(page)).toMatchObject({ at: 0, keep: 1 });
      // Back brings Work with that project open, on its own view.
      await page.goBack();
      await rested(page, REPOS.at(-1)!);
      await expect.poll(async () => (await ridden(page)).at, { timeout: 4000 }).toBeCloseTo(1, 3);
      expect((await ridden(page)).keep).toBe(1);
    });
  }

  test('a pull let go short of half-way comes back to the open view, whole', async ({ page }) => {
    await atTop(page, 2);
    const open = await ridden(page);
    const size = page.viewportSize()!;
    await page.mouse.move(size.width * 0.55, size.height * 0.34);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) {
      await page.mouse.move(size.width * 0.55 - 25 * i, size.height * 0.34);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(200);
    await page.mouse.up();
    await quiet(page);
    await expect(page.locator("main[data-page='work']")).toBeVisible();
    expect(await ridden(page)).toEqual(open);
    await rested(page, REPOS[2]!);
  });

  test('a pressed name leaves from the open view, and the next place has its own', async ({ page }) => {
    await page.goto('/writing/');
    await settle(page);
    const own = (await ridden(page)).x;
    await atTop(page, REPOS.length - 1);
    await page.locator(".site-nav a[href='/writing/']").click();
    await expect(page).toHaveURL(/\/writing\/$/, { timeout: 10_000 });
    await quiet(page);
    await expect.poll(() => ridden(page), { timeout: 4000 }).toEqual({ x: own, at: 0, keep: 1 });
  });
});

for (const size of [
  { width: 390, height: 844 },
  { width: 320, height: 690 },
]) {
  test.describe(`a phone, ${size.width} × ${size.height}`, () => {
    test.use({ viewport: size, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

    test('the names come first, a line each, with the open leaf’s head in the same window', async ({ page }) => {
      await read(page);
      const boxes = await page.evaluate(() => {
        const box = (el: Element) => {
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height };
        };
        return {
          header: box(document.querySelector('.site-header')!).bottom,
          names: [...document.querySelectorAll('nav[aria-label="Projects"] a')].map(box),
          head: box(document.querySelector('#open > article[data-open] h2')!),
          wide: document.documentElement.scrollWidth,
          top: scrollY,
        };
      });
      expect(boxes.wide).toBe(size.width);
      // Every name is whole in the window, one under the other, each large enough to press; nothing is cut at
      // the window's foot, and the open leaf's head stands right under them.
      let last = boxes.header;
      for (const b of boxes.names) {
        expect(b.top).toBeGreaterThanOrEqual(last - 1);
        expect(b.left).toBeGreaterThanOrEqual(0);
        expect(b.right).toBeLessThanOrEqual(size.width);
        expect(b.height).toBeGreaterThanOrEqual(44);
        expect(b.height).toBeLessThan(64);
        last = b.bottom;
      }
      expect(boxes.head.top).toBeGreaterThan(last);
      expect(boxes.head.bottom).toBeLessThanOrEqual(size.height);
      const home = (await ridden(page)).x;
      await names(page).nth(3).tap();
      await rested(page, REPOS[3]!);
      // The page stays where it is: the leaf under the names is the one that changed, and the painting has ridden
      // a little way along the town.
      expect(await page.evaluate(() => scrollY)).toBe(boxes.top);
      expect((await ridden(page)).x).toBeLessThan(home - 20);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
    });
  });
}

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1512, height: 777 } });

  test('every project is there to read, in order, and each name leads to its leaf', async ({ page }) => {
    await page.goto('/work/');
    const leaves = page.locator('#open > article');
    await expect(leaves).toHaveCount(REPOS.length);
    let last = -Infinity;
    for (const [i, repo] of REPOS.entries()) {
      const one = leaves.nth(i);
      await expect(one).toHaveAttribute('id', `leaf-${repo}`);
      await expect(one).toBeVisible();
      await expect(one).toContainText(selection.projects[repo]!.line);
      await expect(one.locator('figcaption')).toContainText(selection.projects[repo]!.caption);
      const top = (await one.boundingBox())!.y;
      expect(top).toBeGreaterThan(last);
      last = top;
      await expect(names(page).nth(i)).toHaveAttribute('href', `#row-${repo}`);
    }
  });
});
