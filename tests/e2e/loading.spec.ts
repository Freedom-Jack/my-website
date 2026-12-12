import { expect, test, type Page } from '@playwright/test';
import { PHONE, requests, scrollTo, settle } from './support/pages';

/** The narrow panels and (only on touch) the row thumbnails. Full covers are selected separately by CSS. */
const resting = (page: Page) => page.locator('[data-games] img:not([data-art]):visible');
async function expectRestingArt(page: Page, touch: boolean) {
  const count = await page.locator('[data-games] [data-art]').count();
  expect(count).toBeGreaterThan(0);
  await expect(resting(page)).toHaveCount(count * (touch ? 2 : 1));
  await expect
    .poll(() =>
      resting(page).evaluateAll((imgs: HTMLImageElement[]) => imgs.every((i) => i.complete && i.naturalWidth)),
    )
    .toBe(true);
}

test.describe('Home on touch', () => {
  test.use(PHONE);

  test('the first screen shows the panels and warms only the two indexes, without their media', async ({ page }) => {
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
    await expect.poll(routes, { timeout: 10_000 }).toEqual(['/work/', '/writing/']);
    const count = await page.locator('[data-games] [data-art]').count();
    await expect(page.locator('[data-games]')).toBeInViewport();
    await expect(page.locator('[data-games] [data-pick]').first()).not.toBeInViewport();
    await expect(resting(page)).toHaveCount(count);
    expect(urls.filter((u) => u.includes('/games/') && u.endsWith('-s.webp'))).toHaveLength(count);
    expect(urls.filter((u) => /\/(showcase|models)\//.test(u) || /\/games\/.*-(t|a2?)\.webp/.test(u))).toEqual([]);

    const before = await page.locator('[data-games]').boundingBox();
    await scrollTo(page, 50);
    await expectRestingArt(page, true);
    expect((await page.locator('[data-games]').boundingBox())!.height).toBe(before!.height);
    expect(urls.filter((u) => /-a2?\.webp/.test(u) && u.includes('/games/'))).toEqual([]);
  });

  test('a short viewport waits for scroll even when the application scripts never arrive', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 480 });
    const urls = requests(page);
    await page.route('**/_next/**/*.js*', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveAttribute('data-live', /.+/);
    await expect(page.locator('[data-games]')).not.toBeInViewport();
    expect(urls.filter((u) => u.includes('/games/'))).toEqual([]);
    await scrollTo(page, 50);
    await expectRestingArt(page, true);
  });

  test('a data-saving visit does not preload other pages', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    const urls = requests(page);
    await page.goto('/');
    await settle(page);
    // Past the same post-load beat and idle callback that normally prefetch the two routes.
    await page.waitForTimeout(1800);
    expect(urls.filter((u) => u.includes('_rsc='))).toEqual([]);
    await page.locator('.site-nav a[href="/work/"]').tap();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'work');
  });
});

test('the panels load on scroll and only the pointed or focused cover loads', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const urls = requests(page);
  const covers = () => urls.filter((u) => u.includes('/games/') && /-a2?\.webp/.test(u));
  await page.goto('/');
  await settle(page);
  await page.locator('[data-games]').scrollIntoViewIfNeeded();
  await expectRestingArt(page, false);
  expect(covers()).toHaveLength(0);
  const picks = page.locator('[data-games] a[data-pick]');
  await picks.first().focus();
  await expect.poll(covers).toHaveLength(1);
  await picks.nth(1).hover();
  await expect.poll(covers).toHaveLength(2);
});

test.describe('without JavaScript', () => {
  test.use({ ...PHONE, javaScriptEnabled: false });
  test('the screen and touch thumbnails still load', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-games]').scrollIntoViewIfNeeded();
    await expectRestingArt(page, true);
  });
});
