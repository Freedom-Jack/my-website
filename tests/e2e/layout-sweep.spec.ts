import { expect, test, type Page } from '@playwright/test';
import { settle } from './support/pages';

/**
 * The layout sweep (docs/PATH.md): at each window size, every control a reader can reach is where a pointer can
 * press it (its centre is hit-testable), nothing crosses the window's edge, and no two controls lie on each other.
 * It begins with Home, for the lantern. A round that changes a page adds it to PAGES, and its opened states to
 * `states`.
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
const PAGES: { path: string; scope: string; states: State[] }[] = [
  {
    path: '/',
    scope: '.site-header, main',
    states: [
      { name: 'at rest' },
      {
        name: 'the art open on another game',
        reach: async (page) => {
          const lit = page.locator('[data-games] [data-panel][data-lit]');
          await lit.scrollIntoViewIfNeeded();
          await lit.focus();
          await page.keyboard.press('ArrowRight');
          await expect(lit).toHaveAttribute('data-panel', 'azur-promilia', { timeout: 8000 });
          if ((await lit.getAttribute('aria-expanded')) !== 'true') await page.keyboard.press('Enter');
          await expect(page.locator('#opened-cover img[data-art="azur-promilia"]')).toBeVisible();
          await expect(page.locator('#opened-cover [aria-busy="true"]')).toHaveCount(0);
        },
      },
    ],
  },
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
    for (const { path, scope, states } of PAGES) {
      for (const state of states) {
        test(`${path} ${state.name}: every control can be pressed, stays in the window and has its own ground`, async ({
          page,
        }) => {
          await page.goto(path);
          await settle(page);
          await state.reach?.(page);
          const { found, wide, nested } = await controls(page, scope);
          expect(found.length).toBeGreaterThan(6);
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
        });
      }
    }
  });
}
