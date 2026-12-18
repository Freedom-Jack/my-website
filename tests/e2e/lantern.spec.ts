import { expect, test, type Page } from '@playwright/test';
import { PHONE, requests, settle } from './support/pages';

/**
 * Home's games: one revolving lantern. It turns under a mouse, a finger and the keys, carries a throw, comes to
 * rest on one of its eight panels and then runs nothing; the panel at rest says which game it is and opens to its
 * art. (The law of its motion is tests/unit/lantern.test.ts.)
 */
const GAMES = [
  'Arknights',
  'Wuthering Waves',
  'Azur Promilia',
  'Grand Theft Auto VI',
  'Black Myth: Wukong',
  'Phantom Blade Zero',
  'Brotato',
  'Monster Hunter: World',
];
const drum = (page: Page) => page.locator('[data-games] [data-panel]').first().locator('..');
const lit = (page: Page) => page.locator('[data-games] [data-panel][data-lit]');
const named = (page: Page) => page.locator('[data-games] [data-name][data-shown] strong');
const art = (page: Page) => page.locator('#opened-cover img[data-art]');
const covers = (urls: string[]) => [
  ...new Set(
    urls
      .map((url) => new URL(url).pathname)
      .filter((path) => /\/games\/.*-a2?\.webp$/.test(path))
      .map((path) => path.replace(/-[0-9a-f]{8}-a2?\.webp$/, '')),
  ),
];
const angle = (page: Page) => drum(page).evaluate((el: HTMLElement) => Number(el.style.getPropertyValue('--at')));

/** Count every animation frame the page asks for, from before its own scripts run. */
async function countFrames(page: Page) {
  await page.addInitScript(() => {
    const w = window as Window & { __frames?: number };
    w.__frames = 0;
    const ask = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => {
      w.__frames = (w.__frames ?? 0) + 1;
      return ask(run);
    };
  });
}
const frames = (page: Page) => page.evaluate(() => (window as Window & { __frames?: number }).__frames ?? 0);

async function toLantern(page: Page) {
  await page.goto('/');
  await settle(page);
  await page.evaluate(() => {
    const box = document.querySelector('[data-games]')!.getBoundingClientRect();
    const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    const room = innerHeight - header;
    const by = box.height > room ? box.top - header - 8 : box.top + box.height / 2 - (header + room / 2);
    scrollBy({ top: by, behavior: 'instant' });
  });
  await expect(lit(page)).toHaveCount(1);
  await expect(page.locator('[data-games][data-ready]')).toHaveCount(1);
}

/** At rest: exactly on a panel, that panel lit, and nothing running in it. */
async function expectRest(page: Page, name?: string) {
  await expect(lit(page)).toHaveCount(1, { timeout: 8000 });
  expect(Number.isInteger(await angle(page))).toBe(true);
  if (name) await expect(named(page)).toHaveText(name);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (a) =>
                a.playState === 'running' && !!(a.effect as KeyframeEffect | null)?.target?.closest('[data-games]'),
            ).length,
      ),
    )
    .toBe(0);
}

test('at rest it shows one lit panel, names its game in text and has all eight in the page', async ({ page }) => {
  await toLantern(page);
  await expect(page.getByRole('toolbar', { name: 'Game artwork' }).locator('[data-panel]')).toHaveCount(8);
  await expect(lit(page)).toHaveAttribute('data-panel', 'wuthering-waves');
  await expect(named(page)).toHaveText('Wuthering Waves');
  const plate = page.locator('[data-games] [data-name][data-shown]');
  await expect(plate).toContainText('Kuro Games');
  await expect(plate).toContainText('Online · China servers');
  await expect(plate).toContainText('Art for the launch film Waking of a World, May 2024');
  // One tab stop, on the lit panel.
  await expect(page.locator('[data-games] [data-panel][tabindex="0"]')).toHaveCount(1);
  await expect(lit(page)).toHaveAttribute('tabindex', '0');
  // Every game is in the document, as text.
  const all = await page.locator('[data-games] [data-name] strong').allTextContents();
  expect(all).toEqual(GAMES);
});

test('a mouse drag turns it with the paper under the pointer, and letting go settles it on a panel', async ({
  page,
}) => {
  await toLantern(page);
  const front = (await lit(page).boundingBox())!;
  const y = front.y + front.height / 2;
  const from = front.x + front.width * 0.7;
  await page.mouse.move(from, y);
  await page.mouse.down();
  // Past the slack, then in small steps: the same panel stays under the pointer.
  await page.mouse.move(from - 12, y, { steps: 3 });
  const held = await page.evaluate(
    ([x, top]) => document.elementFromPoint(x, top)?.closest('[data-panel]')?.getAttribute('data-panel'),
    [from - 12, y],
  );
  expect(held).toBe('wuthering-waves');
  await page.mouse.move(from - 70, y, { steps: 10 });
  await expect(lit(page)).toHaveCount(0);
  const under = await page.evaluate(
    ([x, top]) => {
      const face = document.elementFromPoint(x, top)?.closest('[data-panel]');
      const box = face?.getBoundingClientRect();
      return { panel: face?.getAttribute('data-panel'), part: box ? (x - box.left) / box.width : -1 };
    },
    [from - 70, y],
  );
  expect(under.panel).toBe('wuthering-waves');
  // It was taken at 0.7 of its width (less the slack): the same paper is still there.
  expect(under.part).toBeGreaterThan(0.5);
  expect(under.part).toBeLessThan(0.8);
  expect(await angle(page)).toBeGreaterThan(1.2);
  // A hand that stops before it lifts throws nothing: the nearest panel takes it.
  await page.waitForTimeout(200);
  await page.mouse.up();
  await expectRest(page);
  expect([1, 2]).toContain(await angle(page));
});

test('a throw carries on, comes to rest on a panel and then asks for no frame', async ({ page }) => {
  await countFrames(page);
  await toLantern(page);
  const front = (await lit(page).boundingBox())!;
  const y = front.y + front.height / 2;
  await page.mouse.move(front.x + front.width * 0.9, y);
  await page.mouse.down();
  await page.mouse.move(front.x - front.width * 0.6, y, { steps: 4 });
  await page.mouse.up();
  await expect(lit(page)).toHaveCount(0);
  await expectRest(page);
  // Further than the hand took it.
  const rested = await angle(page);
  expect(rested).toBeGreaterThanOrEqual(0);
  expect(rested).toBeLessThan(8);
  await expect(named(page)).not.toHaveText('Wuthering Waves');
  // Nothing runs when nothing moves: not one frame is asked for by anything on the page.
  await page.waitForTimeout(400);
  const before = await frames(page);
  await page.waitForTimeout(700);
  expect(await frames(page)).toBe(before);
});

test('a short quick flick lands one panel on, or two', async ({ page }) => {
  await toLantern(page);
  const front = (await lit(page).boundingBox())!;
  const y = front.y + front.height / 2;
  for (const way of [-1, 1]) {
    const start = await angle(page);
    const from = front.x + front.width * (way < 0 ? 0.85 : 0.15);
    await page.mouse.move(from, y);
    await page.mouse.down();
    // 95 px, with no time to speak of between the press and the release.
    await page.mouse.move(from + way * 95, y, { steps: 2 });
    await page.mouse.up();
    await expectRest(page);
    expect([1, 2], `flicked ${way < 0 ? 'left' : 'right'}`).toContain(Math.abs((await angle(page)) - start));
  }
});

test('where there is room the lit game stands in its art unasked, also in a window that came to that size later', async ({
  page,
}) => {
  const urls = requests(page);
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.goto('/');
  await settle(page);
  await expect(page.locator('[data-games][data-ready]')).toHaveCount(1);
  await expect(page.locator('#opened-cover')).toHaveCount(0);
  await page.setViewportSize({ width: 1512, height: 777 });
  // Its sheet is in its place at once; the picture comes when the lantern is near.
  await expect(page.locator('#opened-cover')).toHaveCount(1);
  await page.locator('[data-games]').scrollIntoViewIfNeeded();
  await expect(art(page)).toHaveAttribute('data-art', 'wuthering-waves');
  await expect(art(page)).toBeVisible();
  await expect(lit(page)).toHaveAttribute('aria-expanded', 'true');
  expect(covers(urls)).toEqual(['/games/wuthering-waves']);
  // And it leaves with the room, unless the reader opened it.
  await page.setViewportSize({ width: 1000, height: 600 });
  await expect(page.locator('#opened-cover')).toHaveCount(0);
});

test('coming down the page by the wheel, the art is whole when the lantern is', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 777 });
  await page.goto('/');
  await settle(page);
  await page.mouse.move(700, 400);
  for (let i = 0; i < 14; i++) {
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(50);
  }
  await expect(art(page)).toBeVisible();
  await expect(page.locator('#opened-cover [aria-busy="true"]')).toHaveCount(0);
  await expect(art(page)).toBeInViewport();
});

for (const size of [
  { width: 1512, height: 777 },
  { width: 1280, height: 720 },
  { width: 1100, height: 660 },
]) {
  test(`at ${size.width} × ${size.height} nothing of the lantern's rises into his name, down to the page's end`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await toLantern(page);
    await expect(art(page)).toBeVisible();
    for (const portion of [0.5, 0.65, 0.8, 0.9, 1]) {
      const clash = await page.evaluate(async (fraction) => {
        scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * fraction, behavior: 'instant' });
        await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
        const name = [...document.querySelector('main h1')!.closest('header')!.children].map((line) =>
          line.getBoundingClientRect(),
        );
        const parts = [
          '[data-games] header',
          '#opened-cover',
          '[data-games] [data-name][data-shown]',
          '[data-games] p',
          '[data-games] [role="toolbar"]',
        ];
        return parts.filter((part) => {
          const box = document.querySelector(part)!.getBoundingClientRect();
          return name.some(
            (line) =>
              box.left < line.right + 12 &&
              box.right > line.left - 12 &&
              box.top < line.bottom + 12 &&
              box.bottom > line.top - 12,
          );
        });
      }, portion);
      expect(clash, `${portion} of the way down`).toEqual([]);
    }
  });
}

test('the keys step, go to the ends, open and close, and never lose the focus', async ({ page }) => {
  await toLantern(page);
  await lit(page).focus();
  await page.keyboard.press('ArrowRight');
  await expectRest(page, 'Azur Promilia');
  await expect(lit(page)).toBeFocused();
  // The focus can be seen: a ring round the lit picture.
  expect(
    await lit(page)
      .locator('img')
      .evaluate((img) => getComputedStyle(img).outlineStyle),
  ).toBe('solid');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expectRest(page, 'Arknights');
  await expect(lit(page)).toBeFocused();
  // Round the back, the shorter way.
  await page.keyboard.press('ArrowLeft');
  await expectRest(page, 'Monster Hunter: World');
  await page.keyboard.press('Home');
  await expectRest(page, 'Arknights');
  await page.keyboard.press('End');
  await expectRest(page, 'Monster Hunter: World');
  await expect(lit(page)).toBeFocused();
  await expect(lit(page)).toHaveAttribute('data-panel', 'monster-hunter-world');

  const open = async () => (await lit(page).getAttribute('aria-expanded')) === 'true';
  if (await open()) await page.keyboard.press('Escape');
  await expect(page.locator('#opened-cover')).toHaveCount(0);
  await expect(lit(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(art(page)).toHaveAttribute('data-art', 'monster-hunter-world');
  await expect(art(page)).toBeVisible();
  await expect(page.locator('[data-games] [data-name][data-shown]')).toContainText('Capcom');
  await expect(lit(page)).toBeFocused();
  // The others stay within reach while it is open.
  await page.keyboard.press('ArrowRight');
  await expectRest(page, 'Arknights');
  await expect(art(page)).toHaveAttribute('data-art', 'arknights');
  await page.keyboard.press('Escape');
  await expect(page.locator('#opened-cover')).toHaveCount(0);
  await expect(lit(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(art(page)).toBeVisible();
});

test('the large picture is asked for only when the lantern rests: not by a spin, not by a held key', async ({
  page,
}) => {
  const urls = requests(page);
  await toLantern(page);
  await lit(page).focus();
  if ((await lit(page).getAttribute('aria-expanded')) !== 'true') await page.keyboard.press('Enter');
  await expect(art(page)).toHaveAttribute('data-art', 'wuthering-waves');
  expect(covers(urls)).toEqual(['/games/wuthering-waves']);
  // A held key: five panels go by, one picture is asked for.
  await page.keyboard.down('ArrowRight');
  for (let i = 0; i < 40 && (await angle(page)) < 5.4; i++) {
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(40);
  }
  await page.keyboard.up('ArrowRight');
  await expectRest(page);
  const stopped = (await lit(page).getAttribute('data-panel'))!;
  await expect(art(page)).toHaveAttribute('data-art', stopped);
  expect(covers(urls).sort()).toEqual(['/games/wuthering-waves', `/games/${stopped}`].sort());
  // A throw: whatever goes by, one more.
  const front = (await lit(page).boundingBox())!;
  const y = front.y + front.height / 2;
  await page.mouse.move(front.x + front.width * 0.1, y);
  await page.mouse.down();
  await page.mouse.move(front.x + front.width * 1.7, y, { steps: 4 });
  await page.mouse.up();
  await expectRest(page);
  const thrown = (await lit(page).getAttribute('data-panel'))!;
  await expect(art(page)).toHaveAttribute('data-art', thrown);
  expect(covers(urls).length).toBeLessThanOrEqual(3);
});

test('a press on a side panel brings it round, and the note turns the lantern to its game', async ({ page }) => {
  await toLantern(page);
  await page.locator('[data-games] [data-panel="azur-promilia"]').click();
  await expectRest(page, 'Azur Promilia');
  await page.locator('[data-cover-note]').click();
  await expectRest(page, 'Wuthering Waves');
  await expect(art(page)).toHaveAttribute('data-art', 'wuthering-waves');
  await expect(page.locator('[data-games] [data-name][data-shown]')).toContainText('Kuro Games');
  await expect(lit(page)).toBeFocused();
  // Closing by its own control gives the focus back to the lit panel.
  await page.locator('#opened-cover [data-close]').click();
  await expect(page.locator('#opened-cover')).toHaveCount(0);
  await expect(lit(page)).toBeFocused();
});

for (const quiet of ['reduced motion', 'Pause motion'] as const) {
  test.describe(quiet, () => {
    test.use(quiet === 'reduced motion' ? { reducedMotion: 'reduce' } : {});
    test('every game is one key away, and nothing moves on its own', async ({ page }) => {
      await countFrames(page);
      if (quiet === 'Pause motion') await page.addInitScript(() => localStorage.setItem('ink:still', '1'));
      await toLantern(page);
      await lit(page).focus();
      for (let i = 2; i <= 9; i++) {
        const before = await frames(page);
        await page.keyboard.press('ArrowRight');
        // There at once: no turn to wait for.
        expect(Number.isInteger(await angle(page))).toBe(true);
        await expect(named(page)).toHaveText(GAMES[i % 8]);
        await expect(lit(page)).toBeFocused();
        await page.waitForTimeout(120);
        expect(await frames(page)).toBe(before);
      }
      // A drag still follows the hand; let go, it is on a panel at once, whatever the throw.
      const front = (await lit(page).boundingBox())!;
      const y = front.y + front.height / 2;
      await page.mouse.move(front.x + front.width * 0.8, y);
      await page.mouse.down();
      await page.mouse.move(front.x - front.width * 0.4, y, { steps: 3 });
      expect(Number.isInteger(await angle(page))).toBe(false);
      await page.mouse.up();
      expect(Number.isInteger(await angle(page))).toBe(true);
      await expect(lit(page)).toHaveCount(1);
    });
  });
}

for (const phone of [PHONE, { ...PHONE, viewport: { width: 320, height: 690 } }]) {
  test.describe(`a phone, ${phone.viewport.width} × ${phone.viewport.height}`, () => {
    test.use(phone);
    test('a finger turns it, a tap opens the lit panel, and a swipe up or down still scrolls the page', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'Touch sequences use the Chromium input protocol.');
      const urls = requests(page);
      await toLantern(page);
      // It fits: nothing of the lantern crosses the window's edge.
      const box = (await page.locator('[data-games]').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(phone.viewport.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(phone.viewport.width);
      await expect(page.locator('#opened-cover')).toHaveCount(0);
      expect(covers(urls)).toEqual([]);

      const front = (await lit(page).boundingBox())!;
      const y = Math.round(front.y + front.height / 2);
      const x = Math.round(front.x + front.width * 0.75);
      const session = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', px?: number, py?: number) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: px === undefined ? [] : [{ x: px, y: py! }],
        });
      try {
        // Sideways: the drum is in the hand.
        await touch('touchStart', x, y);
        for (let i = 1; i <= 8; i++) {
          await touch('touchMove', x - i * 9, y + (i % 2));
          await page.waitForTimeout(16);
        }
        expect(await angle(page)).toBeGreaterThan(1.3);
        await page.waitForTimeout(160);
        await touch('touchEnd');
        await expectRest(page);
        const turned = await angle(page);
        expect([2, 3]).toContain(turned);
        expect(covers(urls)).toEqual([]);

        // Up the page: the page scrolls, the lantern does not turn.
        const top = await page.evaluate(() => scrollY);
        const again = (await lit(page).boundingBox())!;
        const cx = Math.round(again.x + again.width / 2);
        const cy = Math.round(again.y + again.height * 0.7);
        await touch('touchStart', cx, cy);
        for (let i = 1; i <= 8; i++) {
          await touch('touchMove', cx + (i % 2), cy - i * 14);
          await page.waitForTimeout(16);
        }
        await touch('touchEnd');
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(top + 40);
        expect(await angle(page)).toBe(turned);
        await expect(lit(page)).toHaveCount(1);
      } finally {
        await session.detach();
      }
      // A tap on the lit panel opens its art, with its credit.
      const name = (await named(page).textContent())!;
      await lit(page).tap();
      await expect(art(page)).toBeVisible();
      await expect(art(page)).toHaveAttribute('alt', `Artwork for ${name}`);
      expect(covers(urls)).toHaveLength(1);
      const picture = (await page.locator('#opened-cover').boundingBox())!;
      expect(picture.x).toBeGreaterThanOrEqual(0);
      expect(picture.x + picture.width).toBeLessThanOrEqual(phone.viewport.width);
      await page.locator('#opened-cover [data-close]').tap();
      await expect(page.locator('#opened-cover')).toHaveCount(0);
    });
  });
}

test.describe('without JavaScript', () => {
  test.use({ ...PHONE, javaScriptEnabled: false });
  test('the eight names and their credits are in the page and readable, and no large picture is asked for', async ({
    page,
  }) => {
    const urls = requests(page);
    await page.goto('/');
    await page.locator('[data-games]').scrollIntoViewIfNeeded();
    const rows = page.locator('[data-games] [data-name]');
    await expect(rows).toHaveCount(8);
    for (let i = 0; i < 8; i++) {
      await expect(rows.nth(i).locator('strong')).toBeVisible();
      await expect(rows.nth(i).locator('strong')).toHaveText(GAMES[i]);
    }
    await expect(rows.nth(0)).toContainText('Yostar');
    await expect(rows.nth(0)).toContainText('Online · China servers');
    await expect(rows.nth(0)).toContainText('Half-year anniversary, 2020');
    await expect(rows.nth(7)).toContainText('Capcom');
    await expect(rows.nth(7)).toContainText('On console');
    // The still lantern stands on its first panel.
    await expect(lit(page)).toHaveAttribute('data-panel', 'wuthering-waves');
    await page.waitForLoadState('networkidle');
    expect(covers(urls)).toEqual([]);
  });
});
