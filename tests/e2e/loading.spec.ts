import { expect, test, type Page } from '@playwright/test';
import { PHONE, requests, scrollTo, settle } from './support/pages';

/** Both screen sizes use the same strips. Only choosing a game requests its full cover. */
const resting = (page: Page) => page.locator('[data-games] img:not([data-art]):visible');
const covers = (urls: string[]) => urls.filter((u) => /\/games\/.*-a2?\.webp$/.test(new URL(u).pathname));
async function expectRestingArt(page: Page) {
  const count = await page.locator('[data-games] [data-pick]').count();
  expect(count).toBeGreaterThan(0);
  await expect(resting(page)).toHaveCount(count);
  await expect
    .poll(() =>
      resting(page).evaluateAll((imgs: HTMLImageElement[]) => imgs.every((i) => i.complete && i.naturalWidth)),
    )
    .toBe(true);
}

test.describe('Home on touch', () => {
  test.use(PHONE);

  test('the first screen shows the panels without loading other routes, projects or full artwork', async ({ page }) => {
    const urls = requests(page);
    await page.goto('/');
    await settle(page);
    const routes = () =>
      [
        ...new Set(
          urls
            .map((u) => new URL(u))
            .filter((u) => u.searchParams.has('_rsc'))
            .map((u) => u.pathname),
        ),
      ].sort();
    // Wait past the post-load idle tick. Touch visits should not request Work or the Journal.
    await page.waitForTimeout(1800);
    expect(routes()).toEqual([]);
    await expect(page.locator('[data-games]')).toBeInViewport();
    await expect(page.locator('[data-games] [data-pick]').first()).not.toBeInViewport();
    await expectRestingArt(page);
    const count = await resting(page).count();
    expect(urls.filter((u) => u.includes('/games/') && u.endsWith('-s.webp'))).toHaveLength(count);
    expect(urls.filter((u) => /\/(showcase|models|ask)\//.test(u) || /\/games\/.*-(t|a2?)\.webp/.test(u))).toEqual([]);

    const before = await page.locator('[data-games]').boundingBox();
    await scrollTo(page, 50);
    await expectRestingArt(page);
    expect((await page.locator('[data-games]').boundingBox())!.height).toBe(before!.height);
    expect(covers(urls)).toEqual([]);

    await page.locator('#game-titles > summary').tap();
    expect(covers(urls)).toEqual([]);
    const pick = page.locator('[data-games] [data-pick]').first();
    const home = page.url();
    await pick.tap();
    const selected = (await pick.getAttribute('data-pick'))!;
    await expect(page.locator('#opened-cover img')).toHaveAttribute('data-art', selected);
    await expect.poll(() => covers(urls)).toHaveLength(1);
    await expect(page).toHaveURL(home);
  });

  test('a short viewport shows the writing, then the shelf’s panels, even when the application scripts never arrive', async ({
    page,
  }) => {
    // Home opens on its written piece, so in a window 320 px tall the shelf comes under it. With the application's
    // scripts lost the brush never comes: the picture of the finished writing stands by itself after a while, and
    // the shelf's narrow panels are still the page's own pictures; a full cover is asked for only when a game is
    // chosen.
    await page.setViewportSize({ width: 390, height: 320 });
    const urls = requests(page);
    await page.route('**/_next/**/*.js*', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveAttribute('data-live', /.+/);
    const art = page.locator('main .written__art');
    await expect(art).toBeInViewport();
    await expect(art).toHaveCSS('opacity', '1', { timeout: 8000 });
    await expect(page.locator('main .written canvas')).toHaveCount(0);
    await page.locator('[data-games]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-games]')).toBeInViewport();
    await expect(page.locator('[data-games] button:enabled')).toHaveCount(0);
    await expect(page.locator('[data-js-only]:visible')).toHaveCount(0);
    expect(covers(urls)).toEqual([]);
    await expectRestingArt(page);
    expect(covers(urls)).toEqual([]);
  });

  test('a tap navigates without starting a competing segment prefetch', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await expect(page.locator('html')).toHaveClass(/controls-ready/);
    const flights: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname === '/work/' && url.searchParams.has('_rsc')) {
        flights.push(request.headers()['next-router-prefetch'] ?? 'navigate');
      }
    });
    await page.locator('.site-nav a[href="/work/"]').tap();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'work');
    await expect(page.locator('main h1')).toBeFocused();
    expect(flights).toContain('navigate');
    expect(flights.every((kind) => kind === 'navigate')).toBe(true);
  });

  test('a data-saving visit does not preload other pages', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    const urls = requests(page);
    await page.goto('/');
    await settle(page);
    // Past the same post-load beat that normally prepares the panorama.
    await page.waitForTimeout(1800);
    expect(urls.filter((u) => u.includes('_rsc='))).toEqual([]);
    await page.locator('.site-nav a[href="/work/"]').tap();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'work');
  });
});

test('reading Work and focusing Questions do not start a search, model or illustration replay', async ({ page }) => {
  const urls = requests(page);
  const searches = () => urls.map((u) => new URL(u).pathname).filter((p) => /^\/(ask|models)\//.test(p));
  await page.goto('/work/');
  await settle(page);
  const area = page.locator('section[aria-labelledby="questions-title"]');
  const field = area.getByRole('textbox');
  await field.click();
  await field.fill('Kubernetes');
  expect(searches()).toEqual([]);
  expect(urls.filter((u) => /\/showcase\/.*\/figure\.svg|\.webm|\.mp4/.test(u))).toEqual([]);
  await area.locator('button[type="submit"]').click();
  await expect(area.getByRole('status').locator('mark').first()).toHaveText(/Kubernetes/i);
  expect(searches()).toEqual(['/ask/words.json']);
});

test('hover and focus preview the strips, only activation loads the chosen cover', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const urls = requests(page);
  await page.goto('/');
  await settle(page);
  await page.locator('[data-games]').scrollIntoViewIfNeeded();
  await expectRestingArt(page);
  await page.locator('#game-titles > summary').click();
  const picks = page.locator('[data-games] [data-pick]');
  await page.keyboard.press('Tab');
  await expect(picks.first()).toBeFocused();
  // Wait for the auto-scroll to place another row under the stationary pointer.
  await page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
  await expect(picks.first()).toHaveAttribute('data-accent', 'true');
  await picks.nth(1).hover();
  await expect(picks.nth(1)).toHaveAttribute('data-accent', 'true');
  await page.mouse.move(0, 0);
  await expect(picks.first()).toHaveAttribute('data-accent', 'true');
  expect(covers(urls)).toEqual([]);
  await picks.first().press('Enter');
  await expect.poll(() => covers(urls)).toHaveLength(1);
  await picks.nth(1).click();
  await expect.poll(() => covers(urls)).toHaveLength(2);
  await expect(page.locator('[data-games] [data-art]')).toHaveCount(1);
});

test('a delayed or failed strip keeps a printed title and a working cover', async ({ page }) => {
  const urls = requests(page);
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/games/*-s.webp', async (route) => {
    if (route.request().url().includes('arknights-')) return route.abort();
    await waiting;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const strips = page.getByRole('toolbar').locator('[data-panel]');
    await strips.first().scrollIntoViewIfNeeded();
    await expect(strips.first().getByText('Arknights', { exact: true }).first()).toBeVisible();
    await expect(strips.nth(1).getByText('Wuthering Waves', { exact: true }).first()).toBeVisible();
    expect(covers(urls)).toEqual([]);
    release();
    await expect(strips.nth(1).locator('img')).toBeVisible();
    await expect(strips.nth(1).getByText('Wuthering Waves', { exact: true }).first()).toBeHidden();
    await strips.first().click();
    await expect(page.locator('#opened-cover img[data-art="arknights"]')).toBeVisible();
    expect(covers(urls)).toHaveLength(1);
  } finally {
    release();
  }
});

test.describe('previewing folded titles by touch', () => {
  test.use(PHONE);
  test('a slide reads titles without opening a cover and a tap chooses it', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Touch sequences use the Chromium input protocol.');
    const urls = requests(page);
    await page.goto('/');
    await settle(page);
    await scrollTo(page, 10000);
    const strips = page.getByRole('toolbar').locator('[data-panel]');
    const point = async (i: number) => {
      const box = (await strips.nth(i).boundingBox())!;
      return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
    };
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await point(0)] });
      for (const [i, title] of [
        [2, 'Azur Promilia'],
        [7, 'Monster Hunter: World'],
      ] as const) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [await point(i)] });
        await expect(page.locator('[data-preview]')).toHaveText(title);
        await expect(strips.nth(i)).toHaveAttribute('data-accent', 'true');
      }
      await page.waitForTimeout(140);
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect(page.locator('#opened-cover')).toHaveCount(0);
      expect(covers(urls)).toEqual([]);
      await strips.last().tap();
      await expect(page.locator('#opened-cover img[data-art="monster-hunter-world"]')).toBeVisible();
      expect(covers(urls)).toHaveLength(1);
    } finally {
      await session.detach();
    }
  });
});

test.describe('without JavaScript', () => {
  test.use({ ...PHONE, javaScriptEnabled: false });
  test('the folding screen still loads without requesting full covers', async ({ page }) => {
    const urls = requests(page);
    await page.goto('/');
    await page.locator('[data-games]').scrollIntoViewIfNeeded();
    await expectRestingArt(page);
    await page.locator('#game-titles > summary').tap();
    await expect(page.locator('[data-pick]').first()).toBeVisible();
    const panel = page.locator('[data-panel]').first();
    const current = page.locator('[data-games] details[name][open]');
    expect(covers(urls)).toEqual([]);
    await page.locator('[data-pick]').last().tap();
    await expect(current.locator('[role="img"]')).toBeVisible();
    await expect.poll(() => covers(urls)).toHaveLength(1);
    await current.locator('[data-close]').tap();
    await expect(current).toHaveCount(0);
    await panel.tap();
    await expect(current.locator('[role="img"]')).toBeVisible();
    await expect.poll(() => covers(urls)).toHaveLength(2);
    await current.locator('[data-close]').tap();
    await expectRestingArt(page);
    await expect(page).toHaveURL('/');
  });
});
