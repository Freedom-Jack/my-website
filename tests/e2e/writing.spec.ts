import { expect, test, type Page } from '@playwright/test';
import { PHONE } from './support/pages';

/**
 * Writing (features/writing): one note featured at the head; every note in one compact list, its properties beside
 * its title, the filter beside the list (a search, and every property to choose by, each choice counted), what is
 * chosen kept in the address; a note opens on its own page, every note in the one reading form: its type and topic,
 * its title, its line, its byline with its reading time, then its words in one centred column, signed and sealed.
 */

const ready = async (page: Page, path = '/writing/') => {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};
const rows = (page: Page) => page.locator('[data-notes] > [data-note]');
const shown = (page: Page) => page.locator('[data-notes] > [data-note]:not([hidden])');
/** the rows shown, in the order they stand on the page */
const shownDates = (page: Page) =>
  shown(page).evaluateAll((els) =>
    els
      .map((el) => ({ y: el.getBoundingClientRect().top, d: el.querySelector('time')!.getAttribute('datetime')! }))
      .sort((a, b) => a.y - b.y)
      .map((r) => r.d),
  );

test.describe('a laptop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('one note is featured, and every note is listed once, newest first', async ({ page }) => {
    await ready(page);
    const featured = page.locator('section[aria-labelledby="featured-title"]');
    await expect(featured).toBeVisible();
    const href = await featured.locator('h2 a').getAttribute('href');
    expect(href).toMatch(/^\/writing\/[\w-]+\/$/);
    const all = await rows(page).count();
    expect(all).toBeGreaterThan(0);
    const hrefs = await rows(page)
      .locator('a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(new Set(hrefs).size).toBe(all);
    expect(hrefs).toContain(href);
    const dates = await shownDates(page);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test('the filter stands beside the list, and a choice keeps its notes and says so in the address', async ({
    page,
  }) => {
    await ready(page);
    const all = await rows(page).count();
    const filter = page.getByRole('complementary', { name: 'Filter' });
    const list = page.locator('[data-notes]');
    expect((await filter.boundingBox())!.x + (await filter.boundingBox())!.width).toBeLessThan(
      (await list.boundingBox())!.x,
    );
    const box = filter.getByRole('checkbox', { name: /^Experiment/ });
    test.skip((await box.count()) === 0, 'no experiment in this build');
    await box.check();
    await expect(page).toHaveURL(/[?&]kind=experiment/);
    await expect(shown(page).first()).toBeVisible();
    for (const row of await shown(page).all()) await expect(row).toHaveAttribute('data-kind', 'experiment');
    await expect(page.getByRole('status')).toContainText(/of \d+ notes/);
    await filter.getByRole('button', { name: 'Clear all' }).click();
    await expect(shown(page)).toHaveCount(all);
    await expect(page).not.toHaveURL(/kind=/);
    const search = filter.getByRole('searchbox');
    await search.fill('zzzz no such words');
    await expect(shown(page)).toHaveCount(0);
    await expect(page.locator('[data-none]')).toBeVisible();
    await search.fill('agent');
    await expect(shown(page).first()).toBeVisible();
  });

  test('a choice named in the address is chosen, and the order can be turned', async ({ page }) => {
    await ready(page, '/writing/?topic=evaluation');
    const box = page.getByRole('checkbox', { name: /^Evaluation/ });
    test.skip((await box.count()) === 0, 'no note about evaluation in this build');
    await expect(box).toBeChecked();
    for (const row of await shown(page).all()) await expect(row).toHaveAttribute('data-topic', 'evaluation');
    await ready(page);
    // (the order is a dropdown: a pill, and under it a sheet of choices that the keys can walk)
    const pill = page.getByRole('button', { name: /^Sort/ });
    await pill.click();
    await expect(pill).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('option', { name: 'Oldest first' }).click();
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(page).toHaveURL(/[?&]sort=oldest/);
    const dates = await shownDates(page);
    expect(dates).toEqual([...dates].sort());
    await pill.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(pill).toBeFocused();
  });

  test('a row opens its note anywhere it is pressed', async ({ page }) => {
    await ready(page);
    const row = rows(page).first();
    const href = (await row.locator('a').getAttribute('href'))!;
    await row.scrollIntoViewIfNeeded();
    const box = (await row.boundingBox())!;
    await page.mouse.click(box.x + box.width - 40, box.y + box.height / 2);
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test('every note opens in the one reading form, its words in one centred column', async ({ page }) => {
    await ready(page);
    const hrefs = await rows(page)
      .locator('a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    for (const href of hrefs) {
      await ready(page, href);
      const article = page.locator('article[aria-labelledby="note-title"]');
      await expect(article.locator('h1')).toHaveCount(1);
      await expect(article.locator('header')).toContainText(/\d+ min read/);
      // (its facts: when it was published and how long it is, at least)
      const facts = page.getByRole('complementary', { name: 'About this note' });
      await expect(facts).toContainText('Published');
      await expect(facts).toContainText(/\d+ words/);
      await expect(article.locator('footer')).toContainText('Qijin Xu');
      const boxes = await article
        .locator('[data-prose] > p')
        .evaluateAll((ps) => ps.map((p) => p.getBoundingClientRect().toJSON() as DOMRect));
      expect(boxes.length).toBeGreaterThan(0);
      const prose = (await article.locator('[data-prose]').boundingBox())!;
      for (const b of boxes) expect(b.width).toBeLessThanOrEqual(680);
      // (the column stands in the middle of the window, its head over it)
      const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
      expect(Math.abs(prose.x + prose.width / 2 - mid)).toBeLessThan(4);
      const title = (await article.locator('h1').boundingBox())!;
      expect(Math.abs(title.x + title.width / 2 - mid)).toBeLessThan(4);
    }
  });

  test("a commit's seal names its commit and leads to it", async ({ page }) => {
    await ready(page);
    const hrefs = await rows(page)
      .locator('a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    let found = false;
    for (const href of hrefs) {
      await ready(page, href);
      const seal = page.locator('article footer a[href*="/commit/"]').first();
      if (!(await seal.count())) continue;
      found = true;
      await expect(seal).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/Freedom-Jack\/[\w.-]+\/commit\/[0-9a-f]{40}$/,
      );
      await expect(seal).toHaveAccessibleName(/^Commit [0-9a-f]{7}/);
      const slip = page.locator(`#${await seal.getAttribute('aria-describedby')}`);
      await expect(slip).toContainText(/[0-9a-f]{8}/);
      break;
    }
    test.skip(!found, 'no note in this build is sealed with a public commit');
  });
});

test.describe('a phone', () => {
  test.use(PHONE);
  test('the featured plate stands over its words; the choices fold under one button; the rows stack', async ({
    page,
  }) => {
    await ready(page);
    const plate = page.locator('section[aria-labelledby="featured-title"] a[aria-hidden="true"]');
    const title = page.locator('#featured-title');
    expect((await plate.boundingBox())!.y).toBeLessThan((await title.boundingBox())!.y);
    const choices = page.locator('#note-choices');
    await expect(choices).toBeHidden();
    await page.getByRole('button', { name: /^Filters/ }).click();
    await expect(choices).toBeVisible();
    const boxes = await rows(page).evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect),
    );
    for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.top).toBeGreaterThanOrEqual(boxes[i - 1]!.bottom - 1);
  });
});
