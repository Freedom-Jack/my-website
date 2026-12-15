import { expect, test, type Page } from '@playwright/test';
import { PHONE, requests } from './support/pages';

test.use({ ...PHONE, reducedMotion: 'no-preference' });

/** Functional check only. Routing changes browser cache behavior. Never use this to measure latency. */
async function withScriptsHeld(page: Page, path: string, inspect: () => Promise<void>) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let waiting = 0;
  await page.route('**/_next/**/*.js*', async (route) => {
    waiting++;
    await gate;
    await route.continue();
  });
  try {
    await page.goto(path, { waitUntil: 'commit' });
    await expect(page.locator('main h1')).toBeVisible();
    await expect.poll(() => waiting).toBeGreaterThan(0);
    await expect(page.locator('html')).toHaveClass(/\bjs\b/);
    await expect(page.locator('html')).not.toHaveClass(/controls-ready/);
    await inspect();
    await expect(page.locator('html')).not.toHaveClass(/controls-ready/);
  } finally {
    release();
  }
  await expect(page.locator('html')).toHaveClass(/controls-ready/);
}

test('the header links keep their order and navigate along the river when external scripts fail', async ({ page }) => {
  const documents: string[] = [];
  page.on('request', (req) => {
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()) documents.push(new URL(req.url()).pathname);
  });
  await page.route('**/_next/**/*.js*', (route) => route.abort());
  await page.goto('/');
  const paths = ['/', '/about/', '/work/', '/writing/', '/resume/', '/contact/'];
  expect(
    await page.locator('.site-nav a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
  ).toEqual(paths);
  await expect(page.locator('.site-nav a')).toHaveCount(paths.length);
  for (const href of paths) await expect(page.locator(`.site-nav a[href="${href}"]`)).toBeVisible();
  for (const href of ['/work/', '/writing/']) {
    await page.locator(`.site-nav a[href="${href}"]`).tap();
    await expect(page).toHaveURL(href);
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveAttribute('href', href);
    await expect(page.locator('main h1')).toBeInViewport();
    await expect(page.locator('html')).not.toHaveClass(/controls-ready/);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
  expect(documents).toEqual(['/', '/work/', '/writing/']);
});

test('an open game index keeps its focus and position across hydration', async ({ page }) => {
  const urls = requests(page);
  const summary = page.locator('#game-titles > summary');
  const pick = page.locator('[data-pick]').first();
  let top = 0;
  await withScriptsHeld(page, '/', async () => {
    await expect(page.locator('[data-panel]').first()).toBeVisible();
    await summary.tap();
    await expect(pick).toBeVisible();
    await expect(pick.locator('..')).toHaveJSProperty('open', false);
    await summary.focus();
    await expect(summary).toBeFocused();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    top = await page.evaluate(() => scrollY);
  });
  await expect(summary).toBeFocused();
  await expect(pick).toBeVisible();
  await expect(pick).toBeEnabled();
  expect(Math.abs((await page.evaluate(() => scrollY)) - top)).toBeLessThan(3);
  const covers = () => urls.filter((url) => /\/games\/.*-a2?\.webp$/.test(new URL(url).pathname));
  expect(covers()).toEqual([]);
  await pick.tap();
  await expect(page.locator('#opened-cover img')).toBeVisible();
  await expect(page.locator('#opened-cover img')).toHaveAttribute('data-art', (await pick.getAttribute('data-pick'))!);
  expect(covers()).toHaveLength(1);
  await page.locator('#opened-cover [data-close]').tap();
  await expect(pick).toBeFocused();
});

for (const source of ['panel', 'pick']) {
  test(`a native ${source} tap opens exactly one cover and keeps it when scripts arrive`, async ({ page }) => {
    const urls = requests(page);
    const covers = () => urls.filter((url) => /\/games\/.*-a2?\.webp$/.test(new URL(url).pathname));
    const trigger = page.locator(`[data-${source}]`).nth(1);
    const current = page.locator('[data-games] details[name][open]');
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    let y = 0;
    await withScriptsHeld(page, '/', async () => {
      if (source === 'pick') await page.locator('#game-titles > summary').tap();
      await trigger.tap();
      await expect(current).toHaveCount(1);
      await expect(current.locator('[role="img"]')).toBeVisible();
      const close = current.locator('[data-close]');
      await expect(close).toBeVisible();
      if (source === 'panel') await expect(close).toBeInViewport({ ratio: 1 });
      await expect.poll(covers).toHaveLength(1);
      await trigger.focus();
      await expect(trigger).toBeFocused();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      y = await page.evaluate(() => scrollY);
    });
    await expect(current).toHaveId('opened-cover');
    await expect(current.locator('[role="img"]')).toHaveAttribute(
      'data-art',
      (await trigger.getAttribute(`data-${source}`))!,
    );
    await expect(trigger).toBeFocused();
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(3);
    expect(covers()).toHaveLength(1);
    await page.keyboard.press('Escape');
    await expect(current).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(current.locator('img[data-art]')).toBeVisible();
    expect(errors).toEqual([]);
    await expect(page).toHaveURL('/');
  });
}

test('the Work still and essay are available while scripts are held, then replay works once', async ({ page }) => {
  const urls = requests(page);
  const plate = page.locator('#open > article:first-child figure');
  const still = plate.locator('img');
  const replay = plate.locator('figcaption button');
  const summary = page.locator('main details[id^="essay-"] > summary').first();
  const draws = () => urls.filter((url) => /\/showcase\/.*\/figure\.svg$/.test(new URL(url).pathname));
  await withScriptsHeld(page, '/work/', async () => {
    await still.scrollIntoViewIfNeeded();
    await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(replay).toHaveCount(1);
    await expect(replay).toBeHidden();
    await expect(page.locator('#open > article:first-child a[href]').first()).toBeVisible();
    await summary.tap();
    await summary.focus();
    await expect(summary.locator('..')).toHaveJSProperty('open', true);
  });
  await expect(summary.locator('..')).toHaveJSProperty('open', true);
  await expect(summary).toBeFocused();
  await expect(replay).toBeVisible();
  expect(draws()).toEqual([]);
  await replay.tap();
  await expect(still).toHaveAttribute('src', /^data:image\/svg\+xml/);
  await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(draws()).toHaveLength(1);
});
