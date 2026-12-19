import { expect, test, type Locator, type Page } from '@playwright/test';
import { site } from '../../content/site';
import { selection } from '../../content/projects/selection';
import { PHONE, requests, settle } from './support/pages';

const covers = (page: Page) => page.getByRole('toolbar', { name: 'Game artwork' }).locator('[data-panel]');
const picks = (page: Page) => page.locator('[data-pick]');
const index = (page: Page) => page.locator('#game-titles > summary');
const opened = (page: Page) => page.locator('#opened-cover');

async function clearOfHeader(page: Page, subject: Locator) {
  await expect(subject).toBeVisible();
  await expect
    .poll(async () => {
      const bar = (await page.locator('.site-header').boundingBox())!;
      const rect = await subject.boundingBox();
      return !!rect && rect.y >= bar.y + bar.height - 1 && rect.y + rect.height <= page.viewportSize()!.height + 1;
    })
    .toBe(true);
}

for (const { width, height } of [
  { width: 1366, height: 650 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]) {
  test(`one tab stop for the folded covers at ${width}px, with selection and focus restored`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const requestsMade = requests(page);
    await page.goto('/');
    await settle(page);
    const tabs = covers(page);
    await expect(tabs).toHaveCount(await picks(page).count());
    expect(await tabs.evaluateAll((nodes) => nodes.filter((el) => el.tabIndex === 0))).toHaveLength(1);
    await tabs.first().focus();
    await page.keyboard.press('ArrowLeft');
    await expect(tabs.last()).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.first()).toBeFocused();
    await page.keyboard.press('End');
    await expect(tabs.last()).toBeFocused();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute('data-accent', 'true');
    expect(requestsMade.some((url) => /\/games\/.*-a2?\.webp/.test(url))).toBe(false);
    await page.keyboard.press('Enter');
    await expect(opened(page).locator('summary')).toBeFocused();
    await expect(opened(page).locator('[data-close]')).toHaveText('Close artwork');
    await expect(opened(page).getByRole('img')).toHaveAttribute(
      'data-art',
      (await picks(page).nth(1).getAttribute('data-pick'))!,
    );
    await clearOfHeader(page, opened(page));
    await page.keyboard.press('Escape');
    await expect(opened(page)).toHaveCount(0);
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('Tab');
    await expect(index(page)).toBeFocused();
    await expect(picks(page).first()).toBeHidden();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(picks(page).first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(index(page)).toBeFocused();
    await expect(picks(page).first()).toBeHidden();
    await page.keyboard.press('Tab');
    await expect(page.locator('.tail .still-toggle')).toBeFocused();
  });
}

test.describe('a small touch screen', () => {
  test.use(PHONE);
  test('swiping a cover previews its neighbour, supports cancellation and leaves taps for the detail frame', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Touch sequences use the Chromium input protocol.');
    const urls = requests(page);
    await page.goto('/');
    await settle(page);
    await page.locator('[data-panel="wuthering-waves"]').tap();
    const zoom = opened(page).getByRole('button', { name: /Look closer/ });
    await expect(zoom).toBeVisible();
    const { x, y, width, height } = (await zoom.boundingBox())!;
    const point = (portion: number) => ({ x: Math.round(x + width * portion), y: Math.round(y + height * 0.52) });
    const cdp = await page.context().newCDPSession(page);
    const next = () => urls.some((u) => /azur-promilia-.*-a2?\.webp/.test(u));
    try {
      for (const cancel of [true, false]) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0.76)] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(0.28)] });
        await expect(zoom.getByText('Azur Promilia', { exact: true })).toBeVisible();
        expect(next()).toBe(false);
        if (cancel) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(0.76)] });
          await expect(zoom.getByText('Azur Promilia', { exact: true })).toHaveCount(0);
        }
        // Hold the preview before lifting. An instantaneous fling suppresses the next
        // native tap in Chromium, even on a plain button. Don't delay the tap itself.
        await page.waitForTimeout(140);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await expect(zoom).toHaveAccessibleName(cancel ? /Wuthering Waves/ : /Azur Promilia/);
        await expect(page.getByRole('dialog')).toHaveCount(0);
      }
    } finally {
      await cdp.detach();
    }
    expect(next()).toBe(true);
    await zoom.tap();
    await expect(page.getByRole('dialog', { name: 'Azur Promilia' })).toBeVisible();
    await expect(page).toHaveURL('/');
  });

  test('a long list keeps the last selection and its close action in view', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await index(page).tap();
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 640, height: 360 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(viewport);
      const last = picks(page).last();
      await last.tap();
      await expect(last.locator('..')).toHaveJSProperty('open', true);
      await expect(opened(page).getByRole('img')).toBeVisible();
      await clearOfHeader(page, last);
      await clearOfHeader(page, opened(page));
      await opened(page).locator('[data-close]').tap();
      await expect(last).toBeFocused();
      await expect(last.locator('..')).toHaveJSProperty('open', false);
      await clearOfHeader(page, last);
    }
  });

  test('a late or missing cover never removes the exit or takes over a later choice', async ({ page }) => {
    let release!: () => void;
    const waiting = new Promise<void>((done) => {
      release = done;
    });
    await page.route(/\/games\/arknights-.*-a2?\.webp$/, async (route) => {
      await waiting;
      await route.abort();
    });
    await page.route(/\/games\/wuthering-waves-.*-a2?\.webp$/, (route) => route.abort());
    await page.goto('/');
    await settle(page);
    try {
      await index(page).tap();
      await picks(page).first().tap();
      await expect(opened(page).getByRole('status')).toContainText('Loading');
      await opened(page).locator('[data-close]').tap();
      await picks(page).nth(1).tap();
      await expect(opened(page).getByRole('status')).toHaveText('Artwork unavailable');
      await clearOfHeader(page, opened(page));
      await picks(page).nth(2).tap();
      await expect(opened(page).getByRole('img')).toBeVisible();
    } finally {
      release();
    }
    await expect(opened(page).getByRole('img')).toHaveAttribute('data-art', 'azur-promilia');
    await expect(page).toHaveURL('/');
  });
});

test('Back restores the selected cover, inscription and diagram without replaying a click', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const navigation = (path: string) => page.locator(`.site-nav a[href="${path}"]`);
  const position = () => page.evaluate(() => Math.round(scrollY));
  await page.goto('/');
  await settle(page);
  await index(page).click();
  const choice = picks(page).nth(1);
  await choice.click();
  await clearOfHeader(page, opened(page));
  const y = await position();
  await navigation('/about/').click();
  const study = page.locator('input[data-reading-mark="xing"]');
  await study.check();
  await navigation('/work/').click();
  // (its project is opened by its name first: only the open leaf is in sight)
  const moored = page.locator('nav a[href="#row-northstar-agent-memory"]');
  await moored.scrollIntoViewIfNeeded();
  await moored.click();
  await expect(moored).toHaveAttribute('aria-current', 'true');
  const figure = page.locator('#leaf-northstar-agent-memory figure');
  await figure.scrollIntoViewIfNeeded();
  const mark = figure.getByRole('button', { name: 'Maintenance' });
  await mark.click();
  await navigation('/contact/').click();
  await expect(page.locator('main[data-page="contact"]')).toBeVisible();
  await page.goBack();
  await expect(moored).toHaveAttribute('aria-current', 'true');
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  await expect(mark).toBeVisible();
  await page.goBack();
  await expect(study).toBeChecked();
  await page.goBack();
  await expect(opened(page).getByRole('img')).toHaveAttribute('data-art', (await choice.getAttribute('data-pick'))!);
  await expect.poll(async () => Math.abs((await position()) - y)).toBeLessThan(3);
});

test('a native timeline destination still opens the correct page after leaving via the header', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/resume/');
  await settle(page);
  await page.locator('a[href="#cv-timeline"]').click();
  await page.locator('a[href="#cv-award-2024"]').click();
  const award = page.locator('#cv-award-2024');
  await clearOfHeader(page, award);
  const y = await page.evaluate(() => scrollY);
  await page.locator('.site-nav a[href="/work/"]').click();
  await expect(page.locator('main[data-page="work"]')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/resume\/#cv-award-2024$/);
  await expect(award).toBeInViewport();
  await expect(page.locator('main :is(:target,[data-return-target])')).toHaveAttribute('id', 'cv-award-2024');
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(3);
});

test('the detail frame follows a point and returns to the same open artwork', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await settle(page);
  await page.locator('[data-panel="wuthering-waves"]').click();
  const button = opened(page).getByRole('button', { name: /Look closer/ });
  await button.click();
  const viewer = page.getByRole('dialog', { name: 'Wuthering Waves' });
  const frame = viewer.getByRole('button', { name: /Move the detail/ });
  const x = () => frame.evaluate((el) => parseFloat(getComputedStyle(el, '::after').left));
  const initial = await x();
  await frame.click({ position: { x: 240, y: 65 } });
  await expect.poll(x).toBeGreaterThan(initial + 70);
  const at = await x();
  await frame.press('ArrowLeft');
  await expect.poll(x).toBeLessThan(at - 5);
  const retained = await x();
  await viewer.getByRole('button', { name: 'Full view' }).click();
  await expect(viewer.getByRole('button', { name: 'Choose a detail' })).toBeVisible();
  await viewer.getByRole('button', { name: 'Detail view' }).click();
  await expect.poll(x).toBeCloseTo(retained, 0);
  await frame.press('Enter');
  await expect.poll(x).toBeCloseTo(initial, 0);
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(button).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opened(page)).toHaveCount(0);
  await expect(page.locator('[data-panel="wuthering-waves"]')).toBeFocused();
});

// The six windows of docs/SITE-90.md. The words differ a little between a review and an ordinary build.
for (const viewport of [
  { width: 390, height: 844 },
  { width: 320, height: 690 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1512, height: 777 },
]) {
  test(`About names the person first in the document and shows the marks first, at ${viewport.width} × ${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const urls = requests(page);
    await page.goto('/about/');
    await settle(page);
    const seen = await page.evaluate(() => {
      const main = document.querySelector('main')!;
      const story = [...main.querySelectorAll('p')].find((p) => /reads? both wuxia and xianxia/.test(p.textContent))!;
      const text = [...story.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!;
      const sentence = document.createRange();
      sentence.setStart(text, 0);
      sentence.setEnd(text, text.textContent!.indexOf('.') + 1);
      const marks = main.querySelector('fieldset')!;
      const after = (a: Node, b: Node) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      const first = sentence.getBoundingClientRect();
      const words = story.getBoundingClientRect();
      const study = marks.closest('figure')!.getBoundingClientRect();
      const shown = marks.getBoundingClientRect();
      return {
        marks: [shown.top, shown.bottom],
        title: main.querySelector('h1')!.getBoundingClientRect().bottom,
        order: [
          after(main.querySelector('h1')!, story),
          after(main.querySelector('header')!, story),
          after(story, marks),
          after(marks, main.querySelector('figcaption')!),
        ],
        scroll: scrollY,
        bar: document.querySelector('.site-header')!.getBoundingClientRect().bottom,
        window: [innerWidth, innerHeight],
        sentence: [first.left, first.top, first.right, first.bottom],
        apart: words.bottom <= study.top || words.right <= study.left || words.top >= study.bottom,
        columns: words.right <= study.left,
        wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(seen.order).toEqual([true, true, true, true]);
    expect(seen.scroll).toBe(0);
    const [left, top, right] = seen.sentence as [number, number, number, number];
    // No sentence stands beside the page's name: a tablet upright keeps the words in their own column beside the
    // study; on a laptop and on a phone the marks come first for the eye and the words follow under them. (For a
    // keyboard and a screen reader the words still come first: `order`, above.)
    const beside = viewport.width > 672 && viewport.width < 992;
    expect(top, 'the first sentence about reading starts under the header').toBeGreaterThanOrEqual(seen.bar);
    expect(top, 'and under the page’s name').toBeGreaterThanOrEqual(seen.title);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(seen.window[0]!);
    expect(seen.apart, 'the words about his life stand clear of the study').toBe(true);
    expect(seen.columns, 'the person at the left beside the poem on a tablet, under the marks otherwise').toBe(beside);
    if (!beside) expect(top, 'the words follow the marks').toBeGreaterThanOrEqual(seen.marks[1]!);
    expect(seen.marks[1], 'the three marks are whole in the first window').toBeLessThanOrEqual(seen.window[1]!);
    expect(seen.wide).toBeLessThanOrEqual(0);

    // The marks are the page's only stop, after the words: one group, moved through with the arrows.
    await page.locator('#main').focus();
    await page.keyboard.press('Tab');
    const mark = (name: string) => page.locator(`input[data-reading-mark="${name}"]`);
    await expect(mark('xu')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(mark('xing')).toBeFocused();
    await expect(mark('xing')).toBeChecked();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(mark('seal')).toBeChecked();

    // The page is read to its end and back: the covers stay on Home.
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect(page.locator('main figcaption')).toBeInViewport();
    await expect(page.locator('main img')).toHaveCount(0);
    expect(urls.filter((url) => url.includes('/games/'))).toEqual([]);
  });
}

test('Home opens the Wuthering Waves cover with its studio credit, and closes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const urls = requests(page);
  const large = () => urls.filter((url) => /\/games\/wuthering-waves-.*-a2?\.webp/.test(url));
  await page.goto('/');
  await settle(page);
  expect(large()).toEqual([]);
  const panel = page.locator('[data-panel="wuthering-waves"]');
  await panel.click();
  const art = opened(page).getByRole('img');
  await expect(art).toHaveAttribute('data-art', 'wuthering-waves');
  await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(large().length).toBeGreaterThan(0);
  await clearOfHeader(page, opened(page));
  await expect(opened(page)).toContainText('Kuro Games');
  await expect(opened(page)).toContainText('Waking of a World');
  await opened(page).locator('[data-close]').click();
  await expect(opened(page)).toHaveCount(0);
  await expect(panel).toBeFocused();
  await expect(page).toHaveURL('/');
});

test('Work presents the dated selection with its own references and accessible drawings', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work/');
  await settle(page);
  const items = page.locator('#open > article');
  await expect(items).toHaveCount(Object.keys(selection.projects).length);
  await expect(page.locator('[aria-labelledby="name"]')).toHaveCount(0);
  // (the day the selection was read stands at the object's foot, under the names: nothing is said beside the title)
  await expect(page.locator('nav[aria-label="Projects"] ~ p time')).toHaveAttribute('datetime', selection.date);
  await expect(page.locator('main header.open time')).toHaveCount(0);
  const moorings = page.getByRole('navigation', { name: 'Projects', exact: true }).getByRole('link');
  await expect(moorings).toHaveCount(Object.keys(selection.projects).length);
  for (const [index, [repo, entry]] of Object.entries(selection.projects).entries()) {
    // Every project is named beside the leaf; a press on its name opens its leaf (at once, with motion off).
    const moored = moorings.nth(index);
    await expect(moored).toHaveAttribute('href', '#row-' + repo);
    await moored.click();
    await expect(moored).toHaveAttribute('aria-current', 'true');
    const row = page.locator('#leaf-' + repo);
    await expect(row).toBeVisible();
    await expect(row).toContainText(entry.line);
    await expect(row.locator('figcaption')).toContainText(entry.caption);
    await expect(row.getByRole('link', { name: /^Repository/ })).toHaveAttribute(
      'href',
      new RegExp('^https://github\\.com/Freedom-Jack/' + repo + '/?$', 'i'),
    );
    const image = row.locator('figure img');
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute('alt', /\S{4}/);
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(row.locator('figcaption > button')).toBeHidden();
    const key = row.getByRole('toolbar');
    await expect(key.getByRole('button')).toHaveCount(entry.notes.labels.length);
    await expect(key.locator('button[tabindex="0"]')).toHaveCount(1);
  }
  await moorings.first().click();
  const essay = page.locator('details[id^="essay-"]').first();
  await essay.locator('summary').click();
  await expect(essay.locator('[data-prose] p').first()).toBeVisible();
  await expect(page).toHaveURL('/work/#row-' + Object.keys(selection.projects)[0]);
});

test('diagram keys isolate a group in place and restore the overview without changing the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/work/');
  await settle(page);
  const entry = selection.projects.briefbench!;
  const plate = page.locator('#leaf-briefbench figure');
  await plate.scrollIntoViewIfNeeded();
  const key = plate.getByRole('toolbar');
  const clear = plate.getByRole('button', { name: 'Show the full caption' });
  const caption = plate.locator('figcaption');
  const labels = key.getByRole('button');
  await labels.last().click();
  await expect(labels.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(key.getByText('12 measured')).toBeVisible();
  expect(await key.locator('[data-outcome]').evaluateAll((groups) => groups.map((g) => g.children.length))).toEqual([
    4, 47, 5, 3,
  ]);
  await expect(caption.getByText(entry.notes.labels.at(-1)![3].text)).toBeVisible();
  const h = (await plate.boundingBox())!.height;
  await page.keyboard.press('ArrowRight');
  await expect(labels.first()).toBeFocused();
  await expect(labels.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(caption.getByText(entry.notes.labels[0]![3].text)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(clear).toHaveCount(0);
  await expect(caption.getByText(entry.caption)).toBeVisible();
  expect(Math.abs((await plate.boundingBox())!.height - h)).toBeLessThan(1);
  await labels.last().click();
  await clear.click();
  await expect(labels.last()).toBeFocused();
  await expect(page).toHaveURL('/work/');
  await page.getByRole('link', { name: 'Questions about this work' }).click();
  await expect(page.locator('#questions-title')).toBeInViewport();
  await expect(page).toHaveURL('/work/#questions-title');
});

test('a requested drawing can be replayed, then goes back to the still on a change in motion preference', async ({
  page,
}) => {
  await page.goto('/work/');
  await settle(page);
  const plate = page.locator('#open article figure').first();
  const replay = plate.getByRole('button', { name: /^Replay / });
  const art = plate.getByRole('img');
  const original = await art.getAttribute('src');
  await replay.click();
  await expect(art).toHaveAttribute('src', /^data:image\/svg\+xml/);
  const run = await art.getAttribute('src');
  await replay.click();
  await expect.poll(() => art.getAttribute('src')).not.toBe(run);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(replay).toBeHidden();
  await expect(art).toHaveAttribute('src', original!);
  await expect(art).toBeVisible();
  await expect.poll(() => art.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(replay).toBeVisible();
  await expect(art).toHaveAttribute('src', original!);
});

test('the three contact copy buttons use exactly the visible destinations', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copied = text;
        },
      },
    });
  });
  await page.goto('/contact/');
  await settle(page);
  for (const [name, value] of Object.entries({
    'Copy email': site.email,
    'Copy GitHub URL': site.links.github.url,
    'Copy LinkedIn URL': site.links.linkedin.url,
  })) {
    const button = page.getByRole('button', { name, exact: true });
    await button.click();
    await expect(page.locator('html')).toHaveAttribute('data-copied', value);
    await expect(button).toHaveText('Copied');
    await expect(page).toHaveURL('/contact/');
  }
});

test('a denied copy offers one selected address and restores the right control on close', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
    });
  });

  const checkCopy = async (opener: Locator, address: string) => {
    const manual = page.getByRole('dialog');
    for (const close of ['Escape', 'Done']) {
      await opener.click();
      await expect(manual).toHaveCount(1);
      const input = manual.getByRole('textbox');
      await expect(input).toHaveAccessibleName('Copy this address');
      await expect(input).toHaveValue(address);
      await expect(input).toBeFocused();
      expect(await input.evaluate((f: HTMLInputElement) => [f.selectionStart, f.selectionEnd])).toEqual([
        0,
        address.length,
      ]);
      if (close === 'Done') await manual.getByRole('button', { name: 'Done' }).click();
      else await page.keyboard.press('Escape');
      await expect(page.locator('dialog')).toHaveCount(0);
      await expect(opener).toBeFocused();
    }
  };

  await page.goto('/work/');
  await settle(page);
  await expect(page.locator('dialog')).toHaveCount(0);
  const project = page.locator('#open > article').first();
  const url = await project.getByRole('link', { name: /^Repository/ }).getAttribute('href');
  await checkCopy(project.getByRole('button', { name: /^Copy URL/ }), url!);
  const article = page.locator('details[id^="essay-"]').first();
  await article.locator('summary').click();
  const slug = (await article.getAttribute('id'))!.slice('essay-'.length);
  await checkCopy(article.getByRole('button', { name: /^Copy article URL/ }), site.url + '/writing/' + slug + '/');

  await page.goto('/contact/');
  await settle(page);
  await expect(page.locator('dialog')).toHaveCount(0);
  await checkCopy(page.getByRole('button', { name: 'Copy email' }), site.email);
  await checkCopy(page.getByRole('button', { name: 'Copy GitHub URL' }), site.links.github.url);
  await checkCopy(page.getByRole('button', { name: 'Copy LinkedIn URL' }), site.links.linkedin.url);
});

for (const viewport of [
  { width: 1512, height: 777 },
  { width: 1100, height: 660 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]) {
  test(`the choice in the note opens its credited artwork and leaves room for the signature at ${viewport.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await settle(page);
    const note = page.locator('[data-cover-note]');
    await expect(note).toHaveText('Wuthering Waves');
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await note.focus();
    const y = await page.evaluate(() => scrollY);
    await page.keyboard.press('Enter');
    await expect(opened(page).locator('summary')).toBeFocused();
    await expect(opened(page).getByRole('img')).toHaveAttribute('data-art', 'wuthering-waves');
    await page.keyboard.press('Escape');
    await expect(opened(page)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
    await index(page).click();
    await expect(page.locator('#game-titles')).toHaveJSProperty('open', true);
    for (const portion of [0, 0.5, 0.85, 1]) {
      const gap = await page.evaluate(async (fraction) => {
        scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * fraction, behavior: 'instant' });
        await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
        // (the note is the shelf's caption: it never comes up under his name as a line of its own)
        const choice = document.querySelector('[data-cover-note]')!.closest('p')!;
        const name = document.querySelector('main h1')!;
        return choice.getBoundingClientRect().top - name.getBoundingClientRect().bottom;
      }, portion);
      expect(gap).toBeGreaterThan(16);
    }
  });
}
