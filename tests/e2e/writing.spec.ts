import { expect, test, type Page } from '@playwright/test';
import { journal } from '../../content/journal';
import { site } from '../../content/site';
import { mdxFiles } from '../unit/frontmatter';
import { PHONE } from './support/pages';

const ready = async (page: Page, path = '/writing/') => {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};
const archive = mdxFiles('content/writing').map(({ slug, data }) => ({
  slug,
  href: `/writing/${slug}/`,
  draft: (data as { draft?: boolean }).draft === true,
}));
const publicPosts = archive.filter((p) => !p.draft);
const expected = [...journal].sort((a, b) => b.date.localeCompare(a.date));

const samples = expected.length > 0 && expected.every((e) => e.draft);

for (const viewport of [{ width: 1440, height: 900 }, PHONE.viewport, { width: 320, height: 568 }]) {
  test(`short notes, dates and pictures are readable in place at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const requests: string[] = [];
    page.on('request', (r) => requests.push(new URL(r.url()).pathname));
    await ready(page, '/writing/?order=oldest');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Journal');
    await expect(main.locator('a,form,select,button:not([aria-haspopup="dialog"])')).toHaveCount(0);
    await expect(main.locator('figure button[aria-haspopup="dialog"]')).toHaveCount(
      expected.filter((e) => e.picture).length,
    );
    // (said in the page's line, beside its title: components/page/Opening)
    if (samples) await expect(main.locator('header .open__line')).toHaveText('Sample entries');
    const months = [...new Set(expected.map((p) => p.date.slice(0, 7)))];
    expect(
      await main.locator('h2 time').evaluateAll((nodes) => nodes.map((el) => el.getAttribute('datetime'))),
    ).toEqual(months);
    const articles = main.locator('article');
    await expect(articles).toHaveCount(expected.length);
    let foot = 0;
    for (const [i, entry] of expected.entries()) {
      const article = articles.nth(i);
      await expect(article).toHaveAttribute('id', 'entry-' + entry.id);
      await expect(article.locator('time')).toHaveAttribute('datetime', entry.date);
      // Each entry retains its own date, including the one below a same-day picture.
      await expect(article.locator('time')).toHaveCSS('clip-path', 'none');
      await expect(article.locator('time')).toBeVisible();
      if (entry.draft && !samples) await expect(article.locator('small')).toBeVisible();
      else await expect(article.locator('small')).toBeHidden();
      await expect(article.locator('p')).toHaveText(entry.paragraphs);
      const { x, y, width, height } = await article.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return { x: box.x, y: box.y + scrollY, width: box.width, height: box.height };
      });
      expect(y).toBeGreaterThanOrEqual(foot - 0.5);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(viewport.width + 0.5);
      foot = y + height;
      if (entry.picture) {
        const photo = article.getByRole('img', { name: entry.picture.alt });
        await photo.scrollIntoViewIfNeeded();
        await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
        await expect(article.locator('figcaption')).toHaveText(entry.picture.caption);
      }
    }
    expect(requests).not.toContain('/writing/notes.json');
  });
}

test('a Journal drawing opens in place and returns to the same line, including in still mode', async ({ page }) => {
  const note = expected.find((e) => e.picture?.src === '/images/desk/half-second.svg');
  test.skip(!note, 'No half-second drawing in this edition');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ready(page);
  const open = page.locator('#entry-' + note!.id).getByRole('button', { name: /Explore ½ second|Enlarge/ });
  await expect(open).toHaveAccessibleName(/^Explore ½ second/);
  await open.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const y = await page.evaluate(() => scrollY);
  await open.click();
  const view = page.getByRole('dialog', { name: note!.picture!.caption });
  const slider = view.getByRole('slider');
  await expect(slider).toHaveValue('250');
  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', '0.00 seconds');
  await view.getByRole('button', { name: /Play/ }).click();
  await expect(slider).toHaveValue('500');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(slider).toBeHidden();
  await expect(view.getByRole('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(view).toHaveCount(0);
  await expect(open).toBeFocused();
  await expect(open).toHaveAccessibleName(/^Enlarge/);
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(3);
  await open.click();
  await expect(view.getByRole('button', { name: /Play/ })).toHaveCount(0);
  await view.getByRole('button', { name: 'Close' }).click();
  await expect(open).toBeFocused();
});

test('a shared fragment still lands on a visible note with scripting off', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, ...PHONE });
  try {
    const repeated = expected.find((entry, i) => expected[i - 1]?.date === entry.date);
    for (const target of new Set([expected.at(-1), repeated])) {
      if (!target) continue;
      await page.goto('/writing/#entry-' + target.id);
      const note = page.locator('#entry-' + target.id);
      await expect(note).toBeInViewport();
      const header = await page.locator('.site-header').boundingBox();
      expect((await note.boundingBox())!.y).toBeGreaterThanOrEqual(header!.height - 1);
      await expect(note.locator('p')).toHaveText(target.paragraphs);
      await expect(note.locator('time')).toHaveCSS('clip-path', 'none');
      if (target.draft) {
        await expect(note.locator('small')).toHaveText('Draft');
        await expect(note.locator('small')).toBeVisible();
      } else await expect(note.locator('small')).toHaveCount(0);
    }
  } finally {
    await page.close();
  }
});

test('the public feed, search index and Work reader keep drafts private even on a QA build', async ({ page }) => {
  const index = await (await page.request.get('/writing/notes.json')).json();
  const rss = await (await page.request.get('/writing/feed.xml')).text();
  expect(index.journal).toEqual(expected.filter((entry) => !entry.draft));
  expect(index.notes.map((n: { slug: string }) => n.slug).sort()).toEqual(publicPosts.map((p) => p.slug).sort());
  for (const entry of expected) {
    expect(rss.includes('/writing/#entry-' + entry.id + '</link>')).toBe(!entry.draft);
  }
  await ready(page, '/work/');
  for (const post of archive) {
    expect(rss.includes(post.href + '</link>')).toBe(!post.draft);
    await expect(page.locator('#essay-' + post.slug)).toHaveCount(post.draft ? 0 : 1);
  }
  for (const { href } of archive.filter((post) => post.draft)) {
    await ready(page, href);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  }
});

test('numbered bookmarks lead to Journal, malformed numbers keep the error page', async ({ request }) => {
  for (const page of ['1', '2', '1000']) {
    const response = await request.get('/writing/page/' + page + '/', { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe('/writing/');
  }
  expect((await request.get('/writing/page/nope/')).status()).toBe(404);
});

test.describe('preserved long-form links', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('every post opens in the one reading form, its words in one centred column under its bar', async ({ page }) => {
    for (const { href, draft } of archive) {
      await ready(page, href);
      const article = page.locator('article[aria-labelledby="note-title"]');
      await expect(article.locator('h1')).toHaveCount(1);
      // (the head is its type and topic and its title, no line under it; Jack, 2026-12-02)
      await expect(article.locator('header').first().locator('h1 + *')).toHaveCount(0);
      // (over the words, as OpenAI's: his name, the day, the reading time, and a way to share it)
      const bar = article.getByText(/\d+ min read/).locator('xpath=ancestor::div[1]');
      await expect(bar).toContainText('Qijin Xu');
      const share = bar.getByRole('button', { name: 'Copy link' });
      if (draft) {
        await expect(share).toHaveCount(0);
        await expect(article.locator('header')).toContainText('Unpublished draft');
        await expect(page.locator('main script[type="application/ld+json"]')).toHaveCount(0);
      } else {
        await expect(share).toBeVisible();
      }
      // (its facts: when it was published and how long it is, at least)
      const facts = page.getByRole('complementary', { name: 'About this post' });
      await expect(facts).toContainText(draft ? 'Draft date' : 'Published');
      if (draft) await expect(facts).not.toContainText('Published');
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
    const hrefs = archive.map((post) => post.href);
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

  test('copying a reading address gives feedback, including when permission is denied', async ({ page }) => {
    const href = publicPosts[0]!.href;
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            if (document.documentElement.dataset.copied) throw new Error('denied');
            document.documentElement.dataset.copied = text;
          },
        },
      });
    });
    await ready(page, href);
    const copy = page.getByRole('button', { name: 'Copy link' });
    await copy.click();
    await expect(copy).toHaveText('Link copied');
    await expect(page.locator('html')).toHaveAttribute('data-copied', site.url + href);
    await copy.click();
    const input = page.getByRole('dialog').getByRole('textbox');
    await expect(input).toHaveValue(site.url + href);
    await expect(input).toBeFocused();
    expect(await input.evaluate((e: HTMLInputElement) => e.selectionEnd! - e.selectionStart!)).toBe(
      (site.url + href).length,
    );
    await page.keyboard.press('Escape');
    await expect(copy).toBeFocused();
  });
});

test.describe('a phone', () => {
  test.use(PHONE);
  test("a post's bar keeps its byline and its way to share on the phone's width", async ({ page }) => {
    const href = publicPosts[0]!.href;
    await ready(page, href);
    const copy = page.getByRole('button', { name: 'Copy link' });
    await expect(copy).toBeVisible();
    const box = (await copy.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
  });
});
