import { expect, type Page, test } from '@playwright/test';
import { ask } from '../../content/pages/ask';
import { longDate } from '../../src/lib/dates';
import { selection } from '../../content/projects/selection';
import { requests, settle } from './support/pages';

const MODEL = /\/models\/|\/ask\/index\.json/;
const questions = (page: Page) => page.getByRole('region', { name: ask.title, exact: true });
const otherOrigins = (page: Page, urls: string[]) =>
  urls.filter((u) => /^https?:/.test(u) && new URL(u).origin !== new URL(page.url()).origin);

test('Questions live in Work. Examples return a passage with a source, without loading the model', async ({ page }) => {
  const urls = requests(page);
  await page.goto('/');
  await settle(page);
  await page.keyboard.press('/');
  await expect(questions(page)).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(urls.some((u) => /\/(?:models|ask)\//.test(u))).toBe(false);
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  await area.getByRole('button', { name: ask.examples[0], exact: true }).click();
  await expect(area.locator('blockquote')).toContainText(selection.projects['northstar-agent-memory']!.line);
  await expect(area.getByRole('status')).toContainText('Work · Northstar');
  await expect(area.getByRole('status')).toContainText(longDate(selection.date));
  await expect(area.locator('a')).toHaveCount(0);
  expect(urls.filter((u) => MODEL.test(u))).toEqual([]);
  expect(otherOrigins(page, urls)).toEqual([]);
});

test('revised project answers quote the right passage and identify the dated source', async ({ page }) => {
  const urls = requests(page);
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  const field = area.getByRole('textbox');
  for (const [question, answer, source] of [
    ['What is briefbench?', selection.projects.briefbench!.line, 'briefbench'],
    ['How many tips worked?', selection.projects.briefbench!.caption, 'briefbench'],
    ['What is Stock Insight?', selection.projects['ai-stock-insight']!.line, 'Stock Insight'],
  ] as const) {
    await field.fill(question);
    await field.press('Enter');
    await expect(area.locator('blockquote')).toHaveText(answer);
    await expect(area.getByRole('status')).toContainText(source);
    await expect(area.getByRole('status')).toContainText(longDate(selection.date));
  }
  await field.fill('Which three tips helped in briefbench?');
  await field.press('Enter');
  await expect(area.getByRole('status')).toContainText(ask.unnamedTips);
  await expect(area.getByRole('status')).toContainText(selection.projects.briefbench!.caption);
  await expect(area.getByRole('button', { name: ask.optional, exact: false })).toHaveCount(0);
  await expect(area.getByRole('button', { name: 'How many tips worked?' })).toHaveCount(0);
  expect(urls.filter((url) => MODEL.test(url))).toEqual([]);
  expect(otherOrigins(page, urls)).toEqual([]);
});

test('a project caption brings the drawing to the question without changing the original', async ({ page }) => {
  const urls = requests(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/');
  await settle(page);
  await page.getByRole('link', { name: 'Questions about this work' }).click();
  const area = questions(page);
  const plot = area.locator('figure');
  const field = area.getByRole('textbox');
  const original = page.locator('#leaf-northstar-agent-memory figure');
  await area.getByRole('button', { name: 'What is Northstar?' }).click();
  await expect(area.getByRole('status')).toContainText('Work · Northstar');
  await expect(plot).toHaveCount(0);
  const query = 'How far along is Northstar?';
  await area.getByRole('button', { name: query }).click();
  await expect(area.getByRole('status')).toContainText('Solid stars');
  await expect(plot).toBeInViewport({ ratio: 0.99 });
  const mark = plot.getByRole('button', { name: 'Maintenance' });
  await mark.click();
  await expect(plot.locator('figcaption')).toContainText('double ring');
  await expect(original.locator('[aria-pressed=true]')).toHaveCount(0);
  await mark.press('Escape');
  await expect(mark).toHaveAttribute('aria-pressed', 'false');
  await expect(field).toHaveValue(query);
  await field.fill('How often does Stock Insight check earthquake reports and filings?');
  await field.press('Enter');
  await expect(plot.getByRole('button', { name: /USGS/ })).toBeVisible();
  await expect(plot).toBeInViewport({ ratio: 0.99 });
  await expect(field).toBeInViewport({ ratio: 0.99 });
  await field.fill('How many people did you lead at CGI?');
  await field.press('Enter');
  await expect(area.getByRole('status')).toContainText('Résumé');
  await expect(plot).toHaveCount(0);
  await expect(page).toHaveURL('/work/#questions-title');
  expect(urls.filter((url) => MODEL.test(url))).toEqual([]);
  expect(otherOrigins(page, urls)).toEqual([]);
});

test('article questions find only published headings, return to the question and keep the address', async ({
  page,
}) => {
  const urls = requests(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  const field = area.getByRole('textbox');
  const reader = page.locator('details[id="essay-what-is-an-ai-agent"]');
  for (const question of [
    'Any writing on agents?',
    'Do you have an essay about AI agents?',
    'Can I read about AI agents here?',
  ]) {
    await field.fill(question);
    await field.press('Enter');
    await expect(area.getByRole('button', { name: /Read “What is an AI agent/ })).toBeVisible();
  }
  const question = "What's the difference between an AI agent and an AI assistant?";
  await field.fill(question);
  await field.press('Enter');
  const match = area.getByRole('button', { name: /Read the section/ });
  await match.click();
  await expect(reader.getByRole('group', { name: 'In this article', includeHidden: true })).toContainText(
    /\d+ min read/,
  );
  await expect(reader.locator('[data-prose] > h2').first()).toBeFocused();
  await expect(reader.locator('[data-prose] > h2').first()).toBeInViewport();
  await expect(page).toHaveURL('/work/');
  await reader.getByRole('button', { name: 'Back to question' }).click();
  await expect(match).toBeFocused();
  await expect(match).toBeInViewport();
  await expect(field).toHaveValue(question);
  await expect(reader).not.toHaveAttribute('open');
  await expect(page).toHaveURL('/work/');
  expect(urls.filter((u) => u.includes('/ask/') || MODEL.test(u))).toEqual([]);
  expect(otherOrigins(page, urls)).toEqual([]);
  await field.fill('Any writing on agents and your home address?');
  await field.press('Enter');
  await expect(area.getByRole('status')).toContainText(ask.private);
});

test('broad résumé questions show all passages and their sources in Work', async ({ page }) => {
  const urls = requests(page);
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  const field = area.getByRole('textbox');
  const result = area.getByRole('status');
  const check = async (question: string, passages: RegExp[], sources: (string | RegExp)[]) => {
    await field.fill(question);
    await field.press('Enter');
    await expect(result.locator('blockquote')).toHaveText(passages);
    await expect(result.locator('small')).toHaveText(sources);
    await expect(field).toHaveValue(question);
    await expect(area.locator('a')).toHaveCount(0);
    await expect(page).toHaveURL(/\/work\/$/);
  };
  await check('What is your tech stack?', [/^Python,/, /^PyTorch,/, /^Apache Spark,/, /^Azure,/], ['Résumé · Skills']);
  await check(
    'What certifications do you have?',
    [/^Microsoft Certified:/, /^Google Cloud Professional/],
    ['Résumé · Certifications'],
  );
  await check(
    'Which banks have you worked with?',
    [/TD Bank/, /RBC/],
    [/^Résumé · Experience: Lead AI\/ML Architect/, /^Résumé · Experience: Data Architect/],
  );
  await check('Have you worked with RBC?', [/RBC/], [/^Résumé · Experience: Data Architect/]);
  await check('What AI frameworks do you use?', [/^PyTorch,/], ['Résumé · Skills']);
  await check('What were your grades like?', [/^GPA: 3\.9\/4\.0$/], ['Résumé · Education']);
  await check('How did you do at university?', [/^GPA:/, /^First in Class/, /^Dean’s List/], ['Résumé · Education']);
  await area.getByRole('button', { name: 'Which languages do you code in?' }).click();
  await expect(result.locator('blockquote')).toHaveText([/^Python,/]);
  await expect(result.locator('small')).toHaveText(['Résumé · Skills']);
  expect(urls.filter((url) => MODEL.test(url))).toEqual([]);
  expect(otherOrigins(page, urls)).toEqual([]);
});

test('a typed question stays local and Escape returns to an empty field', async ({ page }) => {
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  const field = area.getByRole('textbox');
  const payloads: string[] = [];
  page.on('request', (r) => payloads.push(r.url() + (r.postData() ?? '')));
  const urls = requests(page);
  await field.fill('Kubernetes inkcanary91');
  await field.press('Enter');
  await expect(area.locator('mark').first()).toHaveText(/Kubernetes/i);
  await expect(area.getByRole('status')).toContainText('Résumé');
  await field.fill('What is your phone number?');
  await field.press('Enter');
  await expect(area.getByRole('status')).toHaveText(ask.private);
  await expect(area.locator('blockquote,mark')).toHaveCount(0);
  await expect(area.getByText(ask.optional, { exact: false })).toHaveCount(0);
  await field.press('Escape');
  await expect(area.getByRole('status')).toBeEmpty();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
  await expect(page).toHaveURL(/\/work\/$/);
  expect(payloads.join(' ')).not.toMatch(/inkcanary91|phone.number/i);
  expect(urls.filter((u) => MODEL.test(u))).toEqual([]);
  expect(otherOrigins(page, urls)).toEqual([]);
});

test('a long phone question wraps and is not saved when leaving Work', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  const field = area.getByRole('textbox');
  const prompt = 'How often does Stock Insight check earthquake reports and filings?';
  await field.fill(prompt);
  await field.press('Enter');
  await expect(area.getByRole('status')).toContainText('Stock Insight');
  await expect(field).toHaveValue(prompt);
  // A paraphrase of the same question should not suggest the very passage on screen.
  await expect(area.getByRole('button', { name: 'How often does Stock Insight check its sources?' })).toHaveCount(0);
  await expect(area.getByRole('button', { name: 'What is Stock Insight?' })).toBeVisible();
  const clipped = await field.evaluate(
    (el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2,
  );
  expect(clipped).toBe(false);
  await page.locator('.site-nav a[href="/resume/"]').click();
  await expect(page.locator('main[data-page="resume"]')).toBeVisible();
  const saved = await page.evaluate(() => [JSON.stringify(sessionStorage), JSON.stringify(localStorage)]);
  expect(saved.join(' ')).not.toContain(prompt);
});

test('a missing corpus is recoverable and a late reply cannot overwrite the next question', async ({ page }) => {
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  const example = (i: number) => area.getByRole('button', { name: ask.examples[i]!, exact: true });
  await page.route('**/ask/words.json', (route) => route.abort(), { times: 1 });
  await example(0).click();
  await expect(area.getByRole('status')).toHaveText(ask.unavailable);
  let resume!: () => void;
  const response = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route('**/ask/words.json', async (route) => {
    await response;
    await route.continue();
  });
  await example(0).click();
  await expect(area.getByRole('status')).toHaveText(ask.fetching);
  await example(1).click();
  resume();
  await expect(area.locator('blockquote')).toContainText('evaluation');
  await expect(area.getByRole('status')).not.toContainText('Northstar');
  await page.context().setOffline(true);
  await example(0).click();
  await expect(area.getByRole('status')).toContainText('Work · Northstar');
});

test('a slow response lets the reader move on even while the field keeps focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/');
  await settle(page);
  const area = questions(page);
  const field = area.getByRole('textbox');
  let release!: () => void;
  const waiting = new Promise<void>((done) => {
    release = done;
  });
  await page.route('**/ask/words.json', async (route) => {
    await waiting;
    await route.continue();
  });
  await field.fill('What is your tech stack?');
  await field.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await field.press('Enter');
  let position: number;
  try {
    await expect(area.getByRole('status')).toHaveText(ask.fetching);
    position = await page.evaluate(() => {
      scrollBy({ top: -48, behavior: 'instant' });
      return scrollY;
    });
    await expect(field).toBeInViewport();
  } finally {
    release();
  }
  await expect(area.locator('blockquote').first()).toBeVisible();
  await expect(field).toBeFocused();
  expect(Math.abs((await page.evaluate(() => scrollY)) - position)).toBeLessThan(2);
});

test('semantic matching loads only after opt-in and stays local', async ({ page }) => {
  test.skip(!process.env.ASK_MODEL, 'fetches the 38 MB model: run with ASK_MODEL=1');
  test.setTimeout(180_000);
  await page.goto('/work/');
  await settle(page);
  const urls = requests(page);
  const area = questions(page);
  const field = area.getByRole('textbox');
  await field.fill('How do you usually evaluate AI agents?');
  await field.press('Enter');
  await expect(area.locator('mark').first()).toBeVisible();
  expect(urls.filter((u) => MODEL.test(u))).toEqual([]);
  const closer = area.getByRole('button', { name: /Search by meaning/ });
  await expect(closer).toContainText(ask.size);
  await closer.click();
  await expect(area.getByRole('status')).toContainText(ask.nearest, { timeout: 150_000 });
  await expect(area.locator('blockquote')).toContainText('evaluation');
  expect(urls.some((u) => u.endsWith('.onnx'))).toBe(true);
  expect(otherOrigins(page, urls)).toEqual([]);
});

for (const [width, height] of [
  [390, 844],
  [844, 390],
] as const) {
  test(`a long search keeps the input below the fixed header at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/work/');
    await settle(page);
    const area = questions(page);
    const field = area.getByRole('textbox');
    await field.fill('model');
    await field.press('Enter');
    await expect(area.getByRole('status')).toContainText(ask.matches);
    await expect(field).toBeFocused();
    const fieldBox = (await field.boundingBox())!;
    const bar = (await page.locator('.site-header').boundingBox())!;
    expect(fieldBox.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    await expect(area.getByRole('status')).toBeInViewport();
    await field.press('Escape');
    await expect(field).toBeFocused();
    await expect(field).toBeInViewport();
  });
}
