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
