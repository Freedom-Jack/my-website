import { expect, test, type Page } from '@playwright/test';
import { PHONE } from './support/pages';

/**
 * Writing (features/writing): one note featured at the head; the list, a page of it drawn with the page and every
 * note in the build's index (/writing/notes.json), asked for only when the reader turns to the list; its properties
 * beside each title, the filter beside the list (a search, and every property to choose by, each choice counted),
 * what is chosen kept in the address and made before a shared address's first paint; "Show more", and numbered pages
 * without a script; a note opens on its own page, every note in the one reading form: its type and topic, its title,
 * its line, its byline with its reading time, then its words in one centred column, signed and sealed.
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

  test('one note is featured, and every note is listed once, newest first', async ({ page }) => {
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
    const dates = await shownDates(page);
    expect(dates).toEqual([...dates].sort().reverse());
    await expect(page.getByRole('button', { name: /^Show \d+ more/ })).toHaveCount(drawn < notes.length ? 1 : 0);
  });

  test('the index of every note is asked for only when the reader turns to the list, and once', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/writing/notes.json')) asked.push(r.url());
    });
    await ready(page);
    await page.waitForTimeout(1000);
    expect(asked).toEqual([]);
    await page.getByRole('complementary', { name: 'Filter' }).hover();
    await expect.poll(() => asked.length).toBe(1);
    expect(asked[0]).toMatch(/\/writing\/notes\.json\?v=[0-9a-f]{10}$/);
    await page.getByRole('searchbox', { name: 'Search the notes' }).fill('a');
    await page.waitForTimeout(300);
    expect(asked).toHaveLength(1);
  });

  test('a shared address shows only its own notes, never the others first', async ({ page }) => {
    const notes = await index(page);
    test.skip(notes.length < 2, 'one note: nothing to choose between');
    const kinds = (await page.request.get('/writing/notes.json').then((r) => r.json())) as {
      notes: { slug: string; kind?: string }[];
    };
    const kind = kinds.notes.find((n) => n.kind)?.kind;
    test.skip(!kind, 'no note has a type');
    // (every frame while the page comes in: the rows the list shows while it can be seen)
    await page.addInitScript(() => {
      const w = window as unknown as { seen: string[][] };
      w.seen = [];
      const look = () => {
        const ol = document.querySelector('[data-notes]');
        if (ol && getComputedStyle(ol).visibility === 'visible')
          w.seen.push([...ol.querySelectorAll<HTMLElement>('[data-note]')].map((li) => li.dataset.kind ?? ''));
        if (performance.now() < 4000) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await ready(page, `/writing/?kind=${kind}`);
    await expect(rows(page).first()).toHaveAttribute('data-kind', kind!);
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => (window as unknown as { seen: string[][] }).seen);
    expect(seen.length).toBeGreaterThan(0);
    for (const frame of seen) for (const k of frame) expect(k).toBe(kind);
  });

  test('"Show more" adds the next notes in place, and without a script the numbered pages lead on', async ({
    page,
    browser,
  }) => {
    const notes = await index(page);
    await ready(page);
    const drawn = await rows(page).count();
    test.skip(drawn >= notes.length, 'every note fits on the first page');
    const before = await page.evaluate(() => scrollY);
    await page.getByRole('button', { name: /^Show \d+ more/ }).click();
    await expect(rows(page)).toHaveCount(Math.min(notes.length, drawn * 2));
    expect(await page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(before);
    const bare = await browser.newContext({ javaScriptEnabled: false });
    const p = await bare.newPage();
    await p.goto('/writing/');
    const older = p.getByRole('link', { name: 'Older notes' });
    await expect(older).toHaveAttribute('href', '/writing/page/2/');
    await older.click();
    await expect(p).toHaveURL(/\/writing\/page\/2\/$/);
    await expect(p.locator('[data-notes] > [data-note]').first()).toHaveAttribute('data-note', notes[drawn]!.slug);
    await bare.close();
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
    // (a property is a row saying what is chosen in it; its choices open on a sheet over the list, and the page
    // never grows for it)
    const type = filter.getByRole('button', { name: /^Type/ });
    await expect(type).toContainText('All');
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    await type.click();
    await expect(type).toHaveAttribute('aria-expanded', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(tall);
    const box = filter.getByRole('checkbox', { name: /^Experiment/ });
    test.skip((await box.count()) === 0, 'no experiment in this build');
    await box.check();
    await expect(type).toContainText('Experiment');
    await page.keyboard.press('Escape');
    await expect(box).toBeHidden();
    await expect(type).toBeFocused();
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
    const topic = page.getByRole('complementary', { name: 'Filter' }).getByRole('button', { name: /^Topic/ });
    await topic.click();
    const box = page.getByRole('checkbox', { name: /^Evaluation/ });
    test.skip((await box.count()) === 0, 'no note about evaluation in this build');
    await expect(box).toBeChecked();
    await expect(topic).toContainText('Evaluation');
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
    const hrefs = await hrefsOf(page);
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
    test.skip(!found, 'no note in this build is sealed with a public commit');
  });
});

test.describe('a phone', () => {
  test.use(PHONE);
  test('the featured plate stands over its words; the filter opens on a sheet over the page; the rows stack', async ({
    page,
  }) => {
    await ready(page);
    const plate = page.locator('section[aria-labelledby="featured-title"] a[aria-hidden="true"]');
    const title = page.locator('#featured-title');
    expect((await plate.boundingBox())!.y).toBeLessThan((await title.boundingBox())!.y);
    const sheet = page.getByRole('dialog', { name: 'Filter' });
    await expect(sheet).toBeHidden();
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.getByRole('button', { name: /^Filters/ }).click();
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: /^Topic/ }).click();
    await expect(sheet.getByRole('checkbox').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(tall);
    await sheet.getByRole('button', { name: 'Done' }).click();
    await expect(sheet).toBeHidden();
    const boxes = await rows(page).evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect),
    );
    for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.top).toBeGreaterThanOrEqual(boxes[i - 1]!.bottom - 1);
  });
});
