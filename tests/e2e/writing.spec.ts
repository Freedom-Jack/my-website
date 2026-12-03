import { expect, test, type Page } from '@playwright/test';
import { PHONE } from './support/pages';

/**
 * The Journal (features/writing): one post featured at the head; the list, a page of it drawn with the page and every
 * post in the build's index (/writing/notes.json), asked for only when the reader turns to the list; its properties
 * beside each title; no filter; the order kept in the address and made before a shared address's first paint; "Show
 * more", and numbered pages without a script; a post opens on its own page, every post in the one reading form: its
 * type and topic and its title (no line under it), then a bar with its byline, its reading time and a way to share it, then its
 * words in one centred column on a clearing, signed and sealed.
 */

const ready = async (page: Page, path = '/writing/') => {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};
const rows = (page: Page) => page.locator('[data-notes] > [data-note]');
/** every note, as the build's index has them (newest first) */
const index = async (page: Page) =>
  ((await (await page.request.get('/writing/notes.json')).json()) as { notes: { slug: string; date: string }[] }).notes;
const hrefsOf = async (page: Page) => (await index(page)).map((n) => `/writing/${n.slug}/`);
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

  test('one post is featured, and every post is listed once, newest first, with no filter', async ({ page }) => {
    await ready(page);
    const featured = page.locator('section[aria-labelledby="featured-title"]');
    await expect(featured).toBeVisible();
    const href = await featured.locator('h2 a').getAttribute('href');
    expect(href).toMatch(/^\/writing\/[\w-]+\/$/);
    const notes = await index(page);
    const drawn = await rows(page).count();
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThanOrEqual(notes.length);
    const hrefs = await rows(page)
      .locator('a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    // (the page draws the newest of them, once each; the rest wait behind "Show more")
    expect(hrefs).toEqual(notes.slice(0, drawn).map((n) => `/writing/${n.slug}/`));
    expect(new Set(hrefs).size).toBe(drawn);
    expect(await hrefsOf(page)).toContain(href);
    // (each row its title alone, no line under it; Jack, 2026-12-02: "just the title")
    const besides = await rows(page).evaluateAll((els) =>
      els.map((el) => {
        const c = el.cloneNode(true) as HTMLElement;
        c.querySelectorAll('a, [class*="props"]').forEach((n) => n.remove());
        return c.textContent!.trim();
      }),
    );
    expect(besides.every((t) => t === '')).toBe(true);
    const dates = await shownDates(page);
    expect(dates).toEqual([...dates].sort().reverse());
    await expect(page.getByRole('button', { name: /^Show \d+ more/ })).toHaveCount(drawn < notes.length ? 1 : 0);
    // (Jack, 2026-12-02: "just get rid of the filter")
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: 'Filter' })).toHaveCount(0);
  });

  test('the index of every post is asked for only when the reader turns to the order, and once', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/writing/notes.json')) asked.push(r.url());
    });
    await ready(page);
    await page.waitForTimeout(1000);
    expect(asked).toEqual([]);
    const pill = page.getByRole('button', { name: /^Sort/ });
    await pill.hover();
    await expect.poll(() => asked.length).toBe(1);
    expect(asked[0]).toMatch(/\/writing\/notes\.json\?v=[0-9a-f]{10}$/);
    await pill.click();
    await page.getByRole('option', { name: 'Oldest first' }).click();
    await page.waitForTimeout(300);
    expect(asked).toHaveLength(1);
  });

  test('a shared address in another order shows that order, never the newest first', async ({ page }) => {
    const notes = await index(page);
    test.skip(notes.length < 2, 'one post: nothing to order');
    const oldest = [...notes].sort((a, b) => a.date.localeCompare(b.date))[0]!.slug;
    // (every frame while the page comes in: the first row the list shows while it can be seen)
    await page.addInitScript(() => {
      const w = window as unknown as { seen: string[] };
      w.seen = [];
      const look = () => {
        const ol = document.querySelector('[data-notes]');
        const first = ol?.querySelector<HTMLElement>('[data-note]');
        if (ol && first && getComputedStyle(ol).visibility === 'visible') w.seen.push(first.dataset.note ?? '');
        if (performance.now() < 4000) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await ready(page, '/writing/?sort=oldest');
    await expect(rows(page).first()).toHaveAttribute('data-note', oldest);
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
    expect(seen.length).toBeGreaterThan(0);
    for (const first of seen) expect(first).toBe(oldest);
  });

  test('"Show more" adds the next posts in place, and without a script the numbered pages lead on', async ({
    page,
    browser,
  }) => {
    const notes = await index(page);
    await ready(page);
    const drawn = await rows(page).count();
    test.skip(drawn >= notes.length, 'every post fits on the first page');
    const before = await page.evaluate(() => scrollY);
    await page.getByRole('button', { name: /^Show \d+ more/ }).click();
    await expect(rows(page)).toHaveCount(Math.min(notes.length, drawn * 2));
    expect(await page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(before);
    const bare = await browser.newContext({ javaScriptEnabled: false });
    const p = await bare.newPage();
    await p.goto('/writing/');
    const older = p.getByRole('link', { name: 'Older posts' });
    await expect(older).toHaveAttribute('href', '/writing/page/2/');
    await older.click();
    await expect(p).toHaveURL(/\/writing\/page\/2\/$/);
    await expect(p.locator('[data-notes] > [data-note]').first()).toHaveAttribute('data-note', notes[drawn]!.slug);
    await bare.close();
  });

  test('the order is a dropdown, kept in the address', async ({ page }) => {
    await ready(page);
    // (the order is a dropdown: a pill, and under it a sheet of choices that the keys can walk; the page never grows)
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    const pill = page.getByRole('button', { name: /^Sort/ });
    await pill.click();
    await expect(pill).toHaveAttribute('aria-expanded', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(tall);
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

  test('a row opens its post anywhere it is pressed', async ({ page }) => {
    await ready(page);
    const row = rows(page).first();
    const href = (await row.locator('a').getAttribute('href'))!;
    await row.scrollIntoViewIfNeeded();
    const box = (await row.boundingBox())!;
    await page.mouse.click(box.x + box.width - 40, box.y + box.height / 2);
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test('every post opens in the one reading form, its words in one centred column under its bar', async ({ page }) => {
    const hrefs = await hrefsOf(page);
    for (const href of hrefs) {
      await ready(page, href);
      const article = page.locator('article[aria-labelledby="note-title"]');
      await expect(article.locator('h1')).toHaveCount(1);
      // (the head is its type and topic and its title, no line under it; Jack, 2026-12-02)
      await expect(article.locator('header').first().locator('h1 + *')).toHaveCount(0);
      // (over the words, as OpenAI's: his name, the day, the reading time, and a way to share it)
      const bar = article.getByText(/\d+ min read/).locator('xpath=ancestor::div[1]');
      await expect(bar).toContainText('Qijin Xu');
      await expect(bar.getByRole('button', { name: 'Copy link' })).toBeVisible();
      // (its facts: when it was published and how long it is, at least)
      const facts = page.getByRole('complementary', { name: 'About this post' });
      await expect(facts).toContainText('Published');
      await expect(facts).toContainText(/\d+ words/);
      await expect(article.locator('footer')).toContainText('Qijin Xu');
      const boxes = await article
        .locator('[data-prose] > p')
        .evaluateAll((ps) => ps.map((p) => p.getBoundingClientRect().toJSON() as DOMRect));
      expect(boxes.length).toBeGreaterThan(0);
      const prose = (await article.locator('[data-prose]').boundingBox())!;
      for (const b of boxes) expect(b.width).toBeLessThanOrEqual(680);
      // (the bar stands over the words, as wide as their column; the facts' rail begins level with it)
      const barBox = (await bar.boundingBox())!;
      expect(barBox.y + barBox.height).toBeLessThanOrEqual(prose.y);
      expect(Math.abs(barBox.x - prose.x)).toBeLessThan(2);
      expect(Math.abs((await facts.boundingBox())!.y - barBox.y)).toBeLessThan(24);
      // (the column stands in the middle of the window, its head over it)
      const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
      expect(Math.abs(prose.x + prose.width / 2 - mid)).toBeLessThan(4);
      const title = (await article.locator('h1').boundingBox())!;
      expect(Math.abs(title.x + title.width / 2 - mid)).toBeLessThan(4);
    }
  });

  test("a commit's seal names its commit and leads to it", async ({ page }) => {
    const hrefs = await hrefsOf(page);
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
    test.skip(!found, 'no post in this build is sealed with a public commit');
  });

  test('"Copy link" copies the address of the post on the site', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const href = (await hrefsOf(page))[0]!;
    await ready(page, href);
    const copy = page.getByRole('button', { name: 'Copy link' });
    await copy.click();
    await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toMatch(new RegExp(`^https://[^/]+${href}$`));
  });
});

test.describe('a phone', () => {
  test.use(PHONE);
  test('the featured plate stands over its words; the rows stack; no filter', async ({ page }) => {
    await ready(page);
    const plate = page.locator('section[aria-labelledby="featured-title"] a[aria-hidden="true"]');
    const title = page.locator('#featured-title');
    expect((await plate.boundingBox())!.y).toBeLessThan((await title.boundingBox())!.y);
    await expect(page.getByRole('button', { name: /^Filters/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Sort/ })).toBeVisible();
    const boxes = await rows(page).evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect),
    );
    for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.top).toBeGreaterThanOrEqual(boxes[i - 1]!.bottom - 1);
  });

  test("a post's bar keeps its byline and its way to share on the phone's width", async ({ page }) => {
    const href = (await hrefsOf(page))[0]!;
    await ready(page, href);
    const copy = page.getByRole('button', { name: 'Copy link' });
    await expect(copy).toBeVisible();
    const box = (await copy.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
  });
});
