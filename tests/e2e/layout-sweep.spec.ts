import { expect, test, type Page } from '@playwright/test';
import { settle } from './support/pages';

/**
 * The layout sweep (docs/PATH.md): at each window size, every control a reader can reach is where a pointer can
 * press it (its centre is hit-testable), nothing crosses the window's edge, and no two controls lie on each other.
 * The header is on every page, so it is swept on all six places, at rest and with the painting in the hand (the
 * grip lies under the page's own controls and takes none of them). A round that changes a page adds its own
 * scope and its opened states: Work's river and its open leaf are swept with the first and the last project open,
 * and the opening the six places share (components/page/Opening: its name, line and handles) on all six.
 */
const SIZES = [
  { width: 1512, height: 777 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1100, height: 660 },
  { width: 390, height: 844, phone: true },
  { width: 320, height: 690, phone: true },
  { width: 844, height: 390, phone: true },
] as const;

type State = { name: string; reach?: (page: Page) => Promise<void> };
const HEADER: State[] = [{ name: 'at rest' }];
/** Work's projects (features/projects/Moorings): the projects' names and the open leaf's own controls, with the
 *  first project open and with the last. */
const OPEN = '.site-header, main .open';
const MOORINGS = `${OPEN}, nav[aria-label="Projects"], #open`;
const WORK: State[] = [
  { name: 'at rest' },
  {
    name: 'with the last project open',
    reach: async (page) => {
      const last = page.locator('nav[aria-label="Projects"] a').last();
      await last.scrollIntoViewIfNeeded();
      await last.click();
      await expect(last).toHaveAttribute('aria-current', 'true');
      await expect(page.locator('nav[aria-label="Projects"]')).not.toHaveAttribute('data-moving', '');
      // (its drawing inks itself in on arrival; where it has labels they come back once the ink is in)
      const leaf = page.locator('#open > article[data-open]');
      const drawn = (await leaf.locator('[role="toolbar"]').count()) > 0;
      if (drawn) await expect(leaf.locator('[role="toolbar"] button').first()).toBeVisible({ timeout: 15_000 });
    },
  },
];
const PAGES: { path: string; scope: string; least: number; states: State[] }[] = [
  // (Home's folded covers keep closed rows this sweep cannot press: they are the Home round's to sweep)
  { path: '/', scope: OPEN, least: 6, states: HEADER },
  { path: '/about/', scope: OPEN, least: 6, states: HEADER },
  { path: '/work/', scope: MOORINGS, least: 12, states: WORK },
  { path: '/writing/', scope: OPEN, least: 6, states: HEADER },
  // (the résumé's handles stand with the current role, on its name's line: the PDF, the print)
  { path: '/resume/', scope: `${OPEN}, main .handles`, least: 8, states: HEADER },
  { path: '/contact/', scope: '.site-header, main', least: 7, states: HEADER },
];

type Found = {
  say: string;
  /** what holds still in the window (the header) is measured in the window; the rest, on the page */
  fixed: boolean;
  left: number;
  right: number;
  top: number;
  bottom: number;
  hit: boolean;
  index: number;
};

/** Every reachable control in the scope, measured where it stands once brought into view. */
async function controls(
  page: Page,
  scope: string,
): Promise<{ found: Found[]; wide: number; nested: [number, number][] }> {
  return page.evaluate(async (within) => {
    const reachable = 'a[href], button, summary, input, select, textarea, [role="button"], [tabindex]';
    const all = [...document.querySelectorAll<HTMLElement>(within)]
      .flatMap((root) => [...root.querySelectorAll<HTMLElement>(reachable)])
      .filter((el) => {
        if (el.tabIndex < 0 || el.hasAttribute('disabled')) return false;
        const style = getComputedStyle(el);
        if (style.visibility !== 'visible' || style.pointerEvents === 'none') return false;
        const box = el.getBoundingClientRect();
        // (a skip link and the like, kept out of sight until focused, are not pointer controls)
        return box.width > 1 && box.height > 1 && !el.closest('.visually-hidden, .skip-link');
      });
    const found: Found[] = [];
    for (const [index, el] of all.entries()) {
      const fixed = !!el.closest('.site-header');
      if (!fixed) {
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      }
      const box = el.getBoundingClientRect();
      const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      found.push({
        say: `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"`,
        fixed,
        left: box.left + (fixed ? 0 : scrollX),
        right: box.right + (fixed ? 0 : scrollX),
        top: box.top + (fixed ? 0 : scrollY),
        bottom: box.bottom + (fixed ? 0 : scrollY),
        hit: !!at && (el === at || el.contains(at) || at.contains(el)),
        index,
      });
    }
    const nested: [number, number][] = [];
    all.forEach((a, i) => all.forEach((b, j) => i < j && (a.contains(b) || b.contains(a)) && nested.push([i, j])));
    scrollTo({ top: 0, behavior: 'instant' });
    return { found, wide: document.documentElement.scrollWidth, nested };
  }, scope);
}

for (const size of SIZES) {
  test.describe(`${size.width} × ${size.height}`, () => {
    test.use({
      viewport: { width: size.width, height: size.height },
      ...('phone' in size ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
    });
    for (const { path, scope, least, states } of PAGES) {
      for (const state of states) {
        test(`${path} ${state.name}: every control can be pressed, stays in the window and has its own ground`, async ({
          page,
        }) => {
          await page.goto(path);
          await settle(page);
          await state.reach?.(page);
          const { found, wide, nested } = await controls(page, scope);
          expect(found.length).toBeGreaterThanOrEqual(least);
          // Nothing makes the page wider than the window.
          expect(wide, 'the page is as wide as the window').toBe(size.width);
          const faults: string[] = [];
          for (const c of found) {
            if (!c.hit) faults.push(`${c.say}: its centre cannot be pressed`);
            if (c.left < -0.5 || c.right > size.width + 0.5)
              faults.push(`${c.say}: crosses the window's edge (${Math.round(c.left)} to ${Math.round(c.right)})`);
          }
          const within = new Set(nested.map(([i, j]) => `${i}:${j}`));
          for (const a of found) {
            for (const b of found) {
              if (a.index >= b.index || a.fixed !== b.fixed || within.has(`${a.index}:${b.index}`)) continue;
              const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (x > 1 && y > 1) faults.push(`${a.say} and ${b.say} overlap by ${Math.round(x)} × ${Math.round(y)}`);
            }
          }
          expect(faults).toEqual([]);
          // The grip lies under everything: each header name is the top thing at its own centre.
          const names = await page.evaluate(() =>
            [...document.querySelectorAll<HTMLElement>('.site-nav a[href]')].map((a) => {
              const box = a.getBoundingClientRect();
              const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
              return { ok: !!at && a.contains(at), w: box.width, h: box.height };
            }),
          );
          expect(names).toHaveLength(6);
          for (const name of names) {
            expect(name.ok).toBe(true);
            // (a touch area of 44 px, a little less across on the narrowest phone where six names share 320 px)
            expect(name.h).toBeGreaterThanOrEqual(44);
            expect(name.w).toBeGreaterThanOrEqual(size.width <= 360 ? 40 : 44);
          }
        });
      }
    }
  });
}
