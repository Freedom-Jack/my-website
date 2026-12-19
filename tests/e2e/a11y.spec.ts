import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { sampledContrast } from './support/contrast';
import {
  fontsReady,
  homeWritten,
  PHONE,
  type Route,
  ROUTES,
  scrollTo,
  settle,
  SMALL_PHONE,
  TABLET,
} from './support/pages';
import { tapsAndOverflow } from './support/taps';

/**
 * Accessibility, on every route:
 *   - axe-core (wcag2a, wcag2aa, wcag21aa, wcag22aa, best-practice) at a laptop's and a phone's width: no serious or
 *     critical violation. The page is judged as a reader who has gone down it meets it (the pieces that load as they
 *     are reached are in).
 *   - the words on the paper: axe cannot judge contrast over the paper's grain (a background image), so it judges
 *     them again on the plain paper colour, with the band out of the way; what it still cannot decide (a link's
 *     drawn underline, a diagram's words) is sampled from the pixels really painted under it.
 *   - the words on the painting (the header's words and what Home inscribes in its sky): sampled from the pixels
 *     painted under them, at the page's top, once the page is being read, and at the page's end: 4.5:1.
 *   - the ground under the words: as a page is read the painting lies behind it, under most of the paper
 *     (styles/band.css). The page's faintest ink, the labels', still reads on the darkest of it: 4.5:1.
 *   - tap targets on a phone: every standalone target at least 44 px tall (a link inside a sentence is WCAG 2.5.8's
 *     exception).
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
/** Rules that must have run on every page: a rule renamed or dropped by an axe update fails here, not silently. */
const RULES = [
  'color-contrast',
  'link-name',
  'button-name',
  'aria-hidden-focus',
  'aria-valid-attr-value',
  'aria-allowed-attr',
  'landmark-one-main',
  'region',
  'page-has-heading-one',
  'heading-order',
  'bypass',
  'target-size',
  'meta-viewport',
  'html-has-lang',
  'document-title',
  'image-alt',
] as const;

/**
 * What the checks below are known to find and are told to leave out, so each still guards everything else. Empty
 * today. An entry here is a defect in src/ waiting for its fix: name the rule or the link's words, say where it is,
 * and take the entry out with the fix (the tap-target check fails on an entry that no longer applies).
 */
const KNOWN = {
  /** axe rule ids left out, by route */
  axe: {} as Partial<Record<Route['id'], string[]>>,
  /** standalone links under 44 px tall on a phone, by their words: `*` is every page */
  small: {} as Partial<Record<Route['id'] | '*', string[]>>,
};

/** Go down the page and back to include lazy images and live pieces. */
async function readThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((done) => setTimeout(done, 60));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

async function openDisclosures(page: Page) {
  // The covers form one exclusive disclosure group. Exercise the index and one full picture together.
  const summaries = page.locator('main details:not([name]) > summary');
  const games = page.locator('#game-titles');
  expect(await summaries.count()).toBeGreaterThan(0);
  for (const summary of await summaries.all()) {
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(summary).toBeFocused();
    await expect(summary.locator('..')).toHaveJSProperty('open', true);
  }
  if (await games.count()) {
    const pick = games.locator('[data-pick]').first();
    await pick.focus();
    await page.keyboard.press('Enter');
    await expect(pick).toBeFocused();
    await expect(games.locator('#opened-cover img[data-art]')).toBeVisible();
  }
}

async function axeOn(page: Page, route: Route, known: string[], expanded = false) {
  await page.goto(route.path);
  await fontsReady(page);
  if (expanded) await openDisclosures(page);
  await readThrough(page);
  const fail: string[] = [];

  // ---- every rule, on the page as it stands
  const axe = await new AxeBuilder({ page })
    .withTags(TAGS)
    .options({ rules: Object.fromEntries(RULES.map((id) => [id, { enabled: true }])) })
    .analyze();
  const ran = new Set([...axe.passes, ...axe.violations, ...axe.incomplete, ...axe.inapplicable].map((x) => x.id));
  expect(
    RULES.filter((id) => !ran.has(id)),
    'rules that did not run',
  ).toEqual([]);
  const say = (v: (typeof axe.violations)[number]) =>
    `${v.id} [${v.impact}] (${v.nodes.length}): ${v.nodes
      .slice(0, 3)
      .map((n) => n.target.join(' '))
      .join(' | ')}`;
  for (const v of axe.violations)
    if ((v.impact === 'serious' || v.impact === 'critical') && !known.includes(v.id)) fail.push(say(v));
  const lesser = axe.violations.filter((v) => v.impact !== 'serious' && v.impact !== 'critical');
  if (lesser.length)
    test.info().annotations.push({ type: 'axe, moderate or minor', description: lesser.map(say).join(' · ') });

  // ---- the words on the paper: contrast against the plain paper colour (the grain and the band set aside)
  const band = await page.addStyleTag({
    content: '.band, .inscription, .site-header { visibility: hidden !important; }',
  });
  // The travelling edge of paper is a gradient under the opening, just like the grain.
  // Set both aside for this solid-colour pass only. The pixel sampler sees the real surface.
  const grain = await page.addStyleTag({ content: 'html, main::before { background-image: none !important; }' });
  const onPaper = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  for (const v of onPaper.violations) fail.push(say(v));
  await grain.evaluate((n) => (n as Element).remove());
  // what axe still could not decide, sampled where it lies on the real paper (not what is hidden from readers)
  const undecided: string[] = [];
  for (const n of onPaper.incomplete.flatMap((v) => v.nodes)) {
    const sel = String(n.target[0]);
    const deco = await page
      .locator(sel)
      .first()
      .evaluate((e) => !!e.closest('[aria-hidden="true"]'))
      .catch(() => false);
    if (!deco) undecided.push(sel);
  }
  if (undecided.length > 45) fail.push(`contrast undecided on ${undecided.length} nodes (45 are sampled)`);
  const notes: string[] = [];
  for (const sel of undecided.slice(0, 45)) {
    const c = await sampledContrast(page, page.locator(sel).first());
    if (c.unsampled === 'missing') fail.push(`contrast: ${sel} was undecided by axe and cannot be sampled`);
    else if (c.unsampled) notes.push(`${sel}: no box`);
    else if (c.worst < c.need) fail.push(`contrast (sampled): ${sel} ${c.worst}:1 < ${c.need}:1 (${c.color})`);
  }
  await band.evaluate((n) => (n as Element).remove());
  test.info().annotations.push({
    type: 'contrast',
    description: `${undecided.length} sampled${notes.length ? `; ${notes.join(' · ')}` : ''}`,
  });
  return fail;
}

for (const size of [
  { name: 'a laptop (1440 × 900)', use: { viewport: { width: 1440, height: 900 } } },
  { name: 'a phone (390 × 844)', use: PHONE },
] as const) {
  test.describe(`axe on ${size.name}`, () => {
    test.use(size.use);
    for (const r of ROUTES) {
      test(r.id, async ({ page }) => {
        expect(await axeOn(page, r, KNOWN.axe[r.id] ?? [])).toEqual([]);
      });
      if (r.id === 'case' || r.id === 'work' || r.id === 'home')
        test(`${r.id} expanded`, async ({ page }) => {
          expect(await axeOn(page, r, [], true)).toEqual([]);
        });
    }
  });
}

// ------------------------------------------------------------------ the words on the painting
/** Measure each visible label where the letters lie, excluding the active underline and hit-area padding.
 *  The six places open on the one opening (.open); the two older bookmarked pages still use .page-head. Home has
 *  a note alongside the name and interests. */
const HEADER = '.site-nav a .site-nav__word';
const OPENING = [
  'main h1',
  'main :is(.open, .opening, .page-head, [aria-labelledby="name"]) :is(p, span, strong, cite, time, a, button)',
].join(', ');
const LINE = 'main .inscription .inscription__en > span';
const FROM = 'main .inscription .inscription__en > cite';
// (where the poem itself is written under Home's painting, its line in English is the writing's caption)
const CAPTION = 'main .written__en > span';
const CAPTION_FROM = 'main .written__en > cite';

/** `short`: a window so short that Home's opening (its writing, then his name) ends under its foot. */
async function wordsOnThePainting(page: Page, route: Route, where: 'top' | 'settled' | 'end', short = false) {
  const fail: string[] = [];
  const sample = async (sel: string, need?: number, own = false) => {
    const all = page.locator(sel);
    let n = 0;
    for (let i = 0; i < (await all.count()); i++) {
      const el = all.nth(i);
      // (what a reader sees: laid out, not let out of sight, inside the window; `own`: with words of its own, not
      // only its children's)
      const seen = await el.evaluate((e, ownWords) => {
        if (ownWords && ![...e.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent?.trim()))
          return false;
        if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
        for (let x: Element | null = e; x; x = x.parentElement)
          if (Number(getComputedStyle(x).opacity) < 0.99) return false;
        const b = e.getBoundingClientRect();
        return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight;
      }, own);
      if (!seen) continue;
      const c = await sampledContrast(page, el, { inPlace: true, need });
      const words = (await el.innerText()).trim().replace(/\s+/g, ' ').slice(0, 28);
      if (c.unsampled) fail.push(`${route.id}, ${where}: "${words}" could not be sampled (${c.unsampled})`);
      else if (c.worst < c.need)
        fail.push(`${route.id}, ${where}: "${words}" ${c.worst}:1 < ${c.need}:1 at ${c.px} px`);
      n++;
    }
    return n;
  };
  // Six fixed links. Where the seal alone identifies Home, measure it as a graphical control (WCAG 1.4.11).
  const sealOnly = await page.locator('.site-header__home .site-nav__word').isHidden();
  const labels = await sample(HEADER, 4.5);
  expect(labels, `${route.id}, ${where}: the header's words`).toBe(sealOnly ? 5 : 6);
  if (sealOnly) {
    // The symbol lives in InkDefs and paints its own fill even when the host text is transparent.
    const hide = await page.addStyleTag({ content: '.seal.__contrast-probe svg { visibility: hidden; }' });
    expect(await sample('.site-header__home .seal', 3)).toBe(1);
    await hide.evaluate((node) => (node as Element).remove());
  }
  if (where === 'top') {
    // the page's opening, where it stands at the page's top: every one of its words (3:1 for the large, 4.5:1 for
    // the rest)
    const words = await sample(OPENING, undefined, true);
    // (Home opens on brush writing, a picture: in a short window his name, under it, is below the window's foot)
    if (!(short && route.id === 'home'))
      expect(words, `${route.id}: the opening's words are in the window at the page's top`).toBeGreaterThan(0);
    if (route.id === 'home') {
      if ((await homeWritten(page)) === 'title') {
        // what is inscribed in Home's sky: small text, 4.5:1
        expect(await sample(LINE, 4.5), 'home: the inscription’s line is in the window at the page’s top').toBe(2);
        expect(await sample(FROM, 4.5)).toBe(1);
      } else if (!short) {
        // the poem's line in English, by the writing under the painting: small text, 4.5:1
        expect(await sample(CAPTION, 4.5), 'home: the writing’s caption is in the window at the page’s top').toBe(2);
        expect(await sample(CAPTION_FROM, 4.5)).toBe(1);
      }
    }
  }
  return fail;
}

for (const size of [
  { name: 'a laptop (1440 × 900)', use: { viewport: { width: 1440, height: 900 } } },
  { name: 'a small laptop (1280 × 720)', use: { viewport: { width: 1280, height: 720 } } },
  { name: 'a tablet (768 × 1024)', use: TABLET },
  { name: 'a phone (390 × 844)', use: PHONE },
] as const) {
  test.describe(`the words on the painting, ${size.name}`, () => {
    test.use(size.use);
    for (const r of ROUTES) {
      test(r.id, async ({ page }) => {
        const fail: string[] = [];
        await page.goto(r.path);
        await settle(page);
        for (const where of ['top', 'settled', 'end'] as const) {
          await scrollTo(page, where === 'top' ? 0 : where === 'settled' ? size.use.viewport.height : 1e6);
          fail.push(...(await wordsOnThePainting(page, r, where)));
        }
        expect(fail).toEqual([]);
      });
    }
  });
}

for (const [width, height] of [
  [320, 390],
  [384, 480],
  [390, 489],
  [390, 455],
  [636, 325],
] as const) {
  test(`Home keeps the inscription legible in a short window (${width} × ${height})`, async ({ page }) => {
    const home = ROUTES.find((r) => r.id === 'home')!;
    await page.setViewportSize({ width, height });
    await page.goto(home.path);
    await settle(page);
    // (where the poem itself is written under the painting, nothing is inscribed in the sky)
    test.skip((await homeWritten(page)) === 'poem', 'this build writes the poem under the painting: the sky is clear');
    expect(await wordsOnThePainting(page, home, 'top', true), `${width} × ${height}`).toEqual([]);
    // A peak behind a single word can occupy less than 5% of the full line. Keep the text inline and
    // measure each word against its own patch of sky as well.
    await page.locator(`${LINE}, ${FROM}`).evaluateAll((lines) => {
      for (const line of lines) {
        const words = line.textContent!.split(/(\s+)/).map((text) => {
          if (!text.trim()) return text;
          const word = document.createElement('span');
          word.textContent = text;
          return word;
        });
        line.replaceChildren(...words);
      }
    });
    const words = await page.locator('main .inscription__en > :is(span, cite) > span').all();
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) {
      const c = await sampledContrast(page, word, { inPlace: true, need: 4.5 });
      expect(c.worst, `${width} × ${height}, "${await word.innerText()}"`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

// ------------------------------------------------------------------ the ground under the words
/**
 * The contrast of the labels' ink (--ink-3, the faintest the page writes with) against the darkest of the ground as
 * it is painted now, the words out of the way: the darkest 8 px patch of the window (a glyph stands on a patch, not
 * on one pixel).
 */
async function groundContrast(page: Page) {
  const style = await page.addStyleTag({
    content: 'main > *, .tail, .site-header, nextjs-portal { visibility: hidden !important; }',
  });
  const png = await page.screenshot({ caret: 'hide' });
  await style.evaluate((n) => (n as Element).remove());
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const lin = (v: number) => {
      const x = v / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    const lum = (r: number, gg: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    const n = Math.max(1, Math.round((8 * c.width) / innerWidth));
    let darkest = 1;
    for (let y = 0; y + n <= c.height; y += n)
      for (let x = 0; x + n <= c.width; x += n) {
        let r = 0;
        let gg = 0;
        let b = 0;
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const at = ((y + j) * c.width + x + i) * 4;
            r += d[at]!;
            gg += d[at + 1]!;
            b += d[at + 2]!;
          }
        darkest = Math.min(darkest, lum(r / (n * n), gg / (n * n), b / (n * n)));
      }
    const probe = document.createElement('i');
    probe.style.color = 'var(--ink-3)';
    document.body.append(probe);
    const ink = getComputedStyle(probe)
      .color.match(/[\d.]+/g)!
      .map(Number);
    probe.remove();
    return Math.round(((darkest + 0.05) / (lum(ink[0]!, ink[1]!, ink[2]!) + 0.05)) * 100) / 100;
  }, png.toString('base64'));
}

for (const size of [
  { name: 'a laptop (1440 × 900)', use: { viewport: { width: 1440, height: 900 } } },
  { name: 'a phone (390 × 844)', use: PHONE },
] as const) {
  test.describe(`the ground under the words, ${size.name}`, () => {
    test.use(size.use);
    test('the labels’ ink reads on the darkest of the painting behind the page', async ({ page }) => {
      const fail: string[] = [];
      // (Home and About stand at the peaks, the darkest place on the scroll)
      for (const r of ROUTES.filter((x) => ['home', 'about', 'work', 'note', 'contact'].includes(x.id))) {
        await page.goto(r.path);
        await settle(page);
        for (const where of ['read', 'end'] as const) {
          await scrollTo(page, where === 'read' ? size.use.viewport.height : 1e6);
          const c = await groundContrast(page);
          if (c < 4.5) fail.push(`${r.id}, ${where}: ${c}:1`);
        }
      }
      expect(fail).toEqual([]);
    });
  });
}

// ------------------------------------------------------------------ tap targets
async function smallTargets(page: Page, route: Route, expanded = false) {
  await page.goto(route.path);
  await fontsReady(page);
  if (expanded) await openDisclosures(page);
  await readThrough(page);
  const m = await page.evaluate(tapsAndOverflow);
  return { small: m.small, offenders: m.offenders };
}

test.describe('tap targets on a phone (360 × 740)', () => {
  test.use(SMALL_PHONE);
  for (const r of ROUTES) {
    test(r.id, async ({ page }) => {
      const m = await smallTargets(page, r);
      const known = [...(KNOWN.small['*'] ?? []), ...(KNOWN.small[r.id] ?? [])];
      const small = m.small
        .filter((t) => !known.includes(t.name))
        .map((t) => `${t.el} '${t.name}' ${t.hitW}×${t.hitH}`);
      expect(small, `${r.id}: standalone targets under 44 px tall`).toEqual([]);
      // (an entry that no longer applies is taken off the list, so the list never hides a new one of the same name)
      const stale = known.filter((name) => !m.small.some((t) => t.name === name));
      expect(stale, `${r.id}: KNOWN.small entries that are no longer small`).toEqual([]);
      expect(m.offenders.slice(0, 3)).toEqual([]);
    });
    if (r.id === 'case' || r.id === 'work' || r.id === 'home')
      test(`${r.id} expanded`, async ({ page }) => {
        expect(await smallTargets(page, r, true)).toEqual({ small: [], offenders: [] });
      });
  }
});

test('the skip link, all six destinations and browser Back work with the keyboard', async ({ page }) => {
  await page.setViewportSize(PHONE.viewport);
  await page.goto('/');
  await settle(page);
  const main = page.getByRole('main');
  const nav = page.getByRole('navigation', { name: 'Main' });
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();
  await expect(page).toHaveURL('/');

  for (const name of ['Contact', 'Résumé', 'Journal', 'Work', 'About', 'Home']) {
    await page.keyboard.press('Shift+Tab');
    const link = nav.getByRole('link', { name, exact: true });
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport({ ratio: 1 });
    await expect(link).toHaveCSS('outline-style', 'solid');
  }
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(main.getByRole('heading', { level: 1, name: 'About' })).toBeFocused();
  await page.goBack();
  await expect(main).toHaveAttribute('data-page', 'home');
  await expect(page).toHaveURL('/');
  await expect(nav.getByRole('link', { name: 'About', exact: true })).toBeFocused();
  await page.goForward();
  await expect(main).toHaveAttribute('data-page', 'about');
  await expect(page).toHaveURL('/about/');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the skip link still targets the main landmark', async ({ page }) => {
    await page.goto('/about/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/about/#main');
    await expect(page.getByRole('main')).toBeFocused();
  });
});

test('Pause motion works with Space and survives a reload, and reduced motion suppresses replays', async ({ page }) => {
  await page.goto('/work/');
  await settle(page);
  const toggle = page.locator('.tail button.still-toggle');
  await expect(toggle).toHaveAccessibleName('Pause motion');
  const replay = page.getByRole('button', { name: /^Replay .+ illustration$/ });
  const moving = () =>
    page
      .locator('.band-frame, .band-veil, .site-header, main, .tail')
      .evaluateAll(
        (roots) =>
          roots.flatMap((e) => e.getAnimations({ subtree: true })).filter((a) => a.playState === 'running').length,
      );
  await expect(replay.first()).toBeVisible();
  await toggle.press('Space');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAccessibleName('Resume motion');
  await expect(page.locator('html')).toHaveClass(/is-still/);
  await expect(replay).toHaveCount(0);
  await expect.poll(moving).toBe(0);
  await page.reload();
  await settle(page);
  await expect(toggle).toHaveAccessibleName('Resume motion');
  await expect(page.locator('html')).toHaveClass(/is-still/);
  await expect.poll(moving).toBe(0);
  await toggle.press('Space');
  await expect(toggle).toHaveAccessibleName('Pause motion');
  await expect(page.locator('html')).not.toHaveClass(/is-still/);
  await expect(replay.first()).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(replay).toHaveCount(0);
  await expect.poll(moving).toBe(0);
});

test('long results keep the keyboard focus visible below the fixed header', async ({ page }) => {
  await page.setViewportSize(PHONE.viewport);
  await page.goto('/work/');
  await settle(page);
  const field = page.getByRole('textbox');
  await field.fill('model');
  await page.keyboard.press('Enter');
  await expect(page.locator('main [role="status"] mark').first()).toBeVisible();
  await expect(field).toBeFocused();
  await expect(field).toBeInViewport({ ratio: 1 });
  const top = await field.evaluate((e) => e.getBoundingClientRect().top);
  const bottom = await page.getByRole('banner').evaluate((e) => e.getBoundingClientRect().bottom);
  expect(top).toBeGreaterThanOrEqual(bottom);
});
