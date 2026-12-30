import { expect, test } from '@playwright/test';
import { hood } from '../../content/craft/hood';
import { workCraft } from '../../content/pages/work-craft';
import { PHONE, requests, scrollTo, settle, SMALL_PHONE } from './support/pages';

/**
 * "Under the hood": the three live pieces, each on the page of the case it is tied to (features/craft), and all
 * three on one sheet on Projects (features/work/Hoods). A piece's data (/craft/<kind>.json) is fetched only as the
 * reader comes near it, never with the page; then it renders: the grammar's mask steps under the reader's hand and
 * writes the case's own record, the search's test shows its marks and its result, the lineage is drawn.
 */
const PIECES = [
  { kind: 'mask', path: '/work/proprietary-language-agent/', title: workCraft.hood.mask.title },
  { kind: 'eval', path: '/work/rag-assistant/', title: workCraft.hood.eval.title },
  { kind: 'lineage', path: '/work/data-operations/', title: workCraft.hood.lineage.title },
] as const;

for (const piece of PIECES) {
  test(`${piece.title}: fetched as it is reached, then it runs`, async ({ page }) => {
    const urls = requests(page);
    const data = `/craft/${piece.kind}.json`;
    await page.goto(piece.path);
    await settle(page);
    const section = page.locator(`#hood-${piece.kind}`);
    await expect(section.getByRole('heading', { name: piece.title })).toHaveCount(1);
    expect(
      urls.filter((u) => u.includes(data)),
      'not fetched with the page',
    ).toEqual([]);

    await section.scrollIntoViewIfNeeded();
    await expect.poll(() => urls.some((u) => u.includes(data)), { timeout: 15_000 }).toBe(true);

    if (piece.kind === 'mask') {
      const record = section.locator('code').first();
      await expect(record).toBeVisible();
      const before = (await record.textContent()) ?? '';
      // (the record opens on the case's own words, mid-record)
      expect(before).toContain('"title": "');
      const next = section.getByRole('button', { name: hood.mask.next, exact: true });
      for (let i = 0; i < 400 && (await next.count()); i += 1) await next.click();
      const after = (await record.textContent()) ?? '';
      expect(after.length).toBeGreaterThan(before.length);
      // the finished record is the case's own: valid JSON, with the status its outcome line states
      const rec = JSON.parse(after) as { status: string; title: string };
      expect(rec.status).toBe('in progress');
      await expect(section.getByText(hood.mask.done)).toBeVisible();
    } else if (piece.kind === 'eval') {
      await expect(section.getByText(/On \d+ questions the search returns the right passage first/)).toBeVisible();
    } else {
      await expect(section.locator('svg[role="img"]')).toBeVisible();
    }
  });
}

test('Projects holds the three pieces on one sheet: nothing of them comes with the page, a row at scale leads down to its piece, and the sheet’s index opens another', async ({
  page,
}) => {
  const urls = requests(page);
  const asked = () =>
    urls.map((u) => new URL(u).pathname).filter((path) => /^\/craft\/(mask|eval|lineage)\.json$/.test(path));
  /** whether the pieces' own stylesheet is in the page (it would hold up the first paint if it came with it) */
  const styled = () =>
    page.evaluate(() =>
      [...document.styleSheets].some((sheet) => {
        try {
          return [...sheet.cssRules].some((rule) => rule.cssText.includes('[data-piece="mask"]'));
        } catch {
          return false;
        }
      }),
    );
  await page.goto('/work/');
  await settle(page);
  expect(asked(), 'no piece’s data is fetched with the page').toEqual([]);
  expect(await styled(), 'the pieces’ stylesheet came with the page').toBe(false);

  // the row at scale whose project has something live leads down to that piece, which opens
  await page.locator('main a[href="#hood-eval"]').click();
  const panel = page.locator('#hood-panel-eval');
  await expect(panel).toBeVisible();
  await expect.poll(asked, { timeout: 15_000 }).toContain('/craft/eval.json');
  await expect(panel.getByText(/On \d+ questions the search returns the right passage first/)).toBeVisible();
  expect(await styled()).toBe(true);

  // the sheet's index opens another, and the first is put away
  const row = page.getByRole('button', { name: workCraft.hood.lineage.title, exact: true });
  await row.click();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#hood-panel-lineage svg[role="img"]')).toBeVisible();
  await expect(panel).toBeHidden();
  // (a piece never opened is never asked for)
  expect(asked()).not.toContain('/craft/mask.json');
});

// (the first piece's module comes only as the reader nears it: the room it will take is kept from the start, in the
// stylesheet, by the window's width: features/projects/projects.module.css)
for (const use of [
  { width: 1512, height: 777 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  PHONE.viewport,
  SMALL_PHONE.viewport,
]) {
  test(`Projects keeps the first piece’s room, ${use.width} × ${use.height}: nothing under the sheet moves when the piece arrives`, async ({
    page,
  }) => {
    await page.setViewportSize(use);
    await page.goto('/work/');
    await settle(page);
    const sheet = page.locator('#hood .sheet');
    const tall = () => sheet.evaluate((el) => el.getBoundingClientRect().height);
    const before = await tall();
    // (the reader goes to the page's end at once: the piece arrives while the footer is under the eye)
    await scrollTo(page, 1e6);
    const piece = page.locator('#hood-panel-mask [data-piece]');
    await expect(piece).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 });
    await expect(piece.locator('code').first()).toBeVisible();
    expect(Math.abs((await tall()) - before), 'the sheet’s height changed').toBeLessThan(2);
  });
}
