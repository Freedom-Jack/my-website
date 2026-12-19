import { expect, test, type Page } from '@playwright/test';
import { work } from '../../content/pages/work';
import { selection } from '../../content/projects/selection';
import { settle } from './support/pages';

/**
 * THE MOORINGS (features/projects/Moorings.tsx): Work's open projects along the river. Every project is named on
 * the water, one is open beside it as a leaf, and the header's stroke lies under the open one. The stroke is
 * pulled along the river by hand, sent by a press or a key, and rests exactly at a mooring. The geometry and the
 * law are tests/unit/river.test.ts and scroll-law.test.ts; here, the hand on the real page.
 */
const REPOS = Object.keys(selection.projects);
const river = (page: Page) => page.getByRole('navigation', { name: work.intro, exact: true });
const names = (page: Page) => river(page).locator('a');
const leaf = (page: Page, repo: string) => page.locator(`#leaf-${repo}`);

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

/** Take the water and pull it `dy` px down the page, leaving the button down. */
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

const rested = async (page: Page, repo: string) => {
  await expect.poll(() => opened(page), { timeout: 5000 }).toEqual({ leaves: [repo], named: [repo], moving: false });
};

for (const size of [
  { width: 1512, height: 777 },
  { width: 1440, height: 900 },
]) {
  test.describe(`${size.width} × ${size.height}`, () => {
    test.use({ viewport: size });

    test('every project is named on the river, one is open, and the whole object stands in one window', async ({
      page,
    }) => {
      await read(page);
      await expect(names(page)).toHaveCount(REPOS.length);
      for (const [i, repo] of REPOS.entries()) await expect(names(page).nth(i)).toHaveAttribute('href', `#row-${repo}`);
      await rested(page, REPOS[0]!);
      const boxes = await page.evaluate(() => {
        const box = (sel: string) => {
          const r = document.querySelector(sel)!.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        };
        return {
          header: box('.site-header').bottom,
          title: box('#work-title'),
          river: box('nav[aria-label="Projects"]'),
          leaf: box('#open'),
          wide: document.documentElement.scrollWidth,
        };
      });
      expect(boxes.wide).toBe(size.width);
      for (const part of [boxes.title, boxes.river, boxes.leaf]) {
        expect(part.top).toBeGreaterThanOrEqual(boxes.header);
        expect(part.bottom).toBeLessThanOrEqual(size.height);
        expect(part.left).toBeGreaterThanOrEqual(0);
        expect(part.right).toBeLessThanOrEqual(size.width);
      }
      // The river lies beside the leaf, not above it, and every name is on it.
      expect(boxes.river.right).toBeLessThanOrEqual(boxes.leaf.left);
      for (const name of await names(page).all()) {
        const b = (await name.boundingBox())!;
        expect(b.y).toBeGreaterThanOrEqual(boxes.river.top);
        expect(b.y + b.height).toBeLessThanOrEqual(boxes.river.bottom);
        expect(b.height).toBeGreaterThanOrEqual(44);
      }
    });
  });
}

test.describe('the hand on the river', () => {
  test.use({ viewport: { width: 1512, height: 777 } });

  test('a pull moves the stroke with the hand, lets the leaf go into the mist, and settles at a mooring', async ({
    page,
  }) => {
    await read(page);
    const before = await page.evaluate(() => scrollY);
    await pull(page, 60);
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
    // Let go before half-way, the hand at rest: it comes back.
    await page.waitForTimeout(140);
    await page.mouse.up();
    await rested(page, REPOS[0]!);
    // A longer pull settles at the next mooring; its leaf is open and its drawing inks itself in once.
    await pull(page, 110);
    await page.waitForTimeout(140);
    await page.mouse.up();
    await rested(page, REPOS[1]!);
    await expect(page).toHaveURL(new RegExp(`#row-${REPOS[1]}$`));
    await expect(leaf(page, REPOS[1]!).locator('figure img')).toHaveAttribute('src', /^data:image\/svg\+xml/);
    await expect(page.locator('#open')).not.toHaveAttribute('style', /opacity/);
    // A quick flick goes one mooring on, and no further.
    await pull(page, 46, { steps: 4, ms: 8 });
    await page.mouse.up();
    await rested(page, REPOS[2]!);
    // Past the last mooring the river gives a little and brings the stroke back.
    await pull(page, 380, { at: 0.1 });
    await page.mouse.up();
    await rested(page, REPOS.at(-1)!);
    // The page itself never moved, and a wheel over the river still scrolls it.
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await page.mouse.wheel(0, 240);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
  });

  test('a press on a name, a press on the water and the arrow keys send the stroke along the river', async ({
    page,
  }) => {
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
    // The water beside the second name.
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

  test('an address that names a project opens it, from outside and from the page itself', async ({ page }) => {
    const repo = REPOS[2]!;
    await read(page, `/work/#row-${repo}`);
    await rested(page, repo);
    await expect(leaf(page, repo).locator('figure img')).toHaveAttribute('src', /figure\.still\.svg/);
    // (as an answer's link does it: the same address, another project)
    await page.evaluate((to) => {
      location.hash = `#row-${to}`;
    }, REPOS[0]!);
    await rested(page, REPOS[0]!);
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
    await pull(page, 90);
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

  test('nothing is pulled, the names do everything and the leaf changes at once, its drawing whole', async ({
    page,
  }) => {
    await read(page);
    await pull(page, 200);
    expect(await opened(page)).toEqual({ leaves: [REPOS[0]], named: [REPOS[0]], moving: false });
    await page.mouse.up();
    await names(page).nth(2).click();
    expect(await opened(page)).toEqual({ leaves: [REPOS[2]], named: [REPOS[2]], moving: false });
    await expect(leaf(page, REPOS[2]!).locator('figure img')).toHaveAttribute('src', /figure\.still\.svg/);
    await page.keyboard.press('ArrowDown');
    expect(await opened(page)).toEqual({ leaves: [REPOS[3]], named: [REPOS[3]], moving: false });
  });
});

for (const size of [
  { width: 390, height: 844 },
  { width: 320, height: 690 },
]) {
  test.describe(`a phone, ${size.width} × ${size.height}`, () => {
    test.use({ viewport: size, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

    test('the leaf comes first, every name can be pressed under it, and nothing crosses the window', async ({
      page,
    }) => {
      await read(page);
      const boxes = await page.evaluate(() => ({
        leaf: document.querySelector('#open')!.getBoundingClientRect().top,
        river: document.querySelector('nav[aria-label="Projects"]')!.getBoundingClientRect().top,
        wide: document.documentElement.scrollWidth,
      }));
      expect(boxes.leaf).toBeLessThan(boxes.river);
      expect(boxes.wide).toBe(size.width);
      for (const name of await names(page).all()) {
        const b = (await name.boundingBox())!;
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(size.width);
        expect(b.height).toBeGreaterThanOrEqual(44);
      }
      await names(page).nth(3).tap();
      await rested(page, REPOS[3]!);
      // The leaf it opened is brought back into the window.
      await expect
        .poll(() => page.evaluate(() => document.querySelector('#open')!.getBoundingClientRect().top))
        .toBeLessThan(size.height * 0.5);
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
