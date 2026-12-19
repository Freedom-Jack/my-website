import { expect, type Page, test } from '@playwright/test';

// Exercise the compositor's strip even on a machine with a fast GPU.
async function open(page: Page, path = '/') {
  await page.setViewportSize({ width: 1024, height: 680 });
  await page.goto(path);
  await page.locator('.band__transit img').evaluate((image: HTMLImageElement) => image.decode());
}

test('a second header press turns the painting from its current position without moving the page', async ({ page }) => {
  await open(page, '/about/');
  const frames = await page.evaluate(() => {
    const strip = document.querySelector<HTMLElement>('.band__transit')!;
    const pose = () => {
      const style = getComputedStyle(strip);
      const main = getComputedStyle(document.querySelector('main')!);
      return { x: new DOMMatrix(style.transform).e, opacity: Number(style.opacity), body: main.transform };
    };
    document.querySelector<HTMLAnchorElement>('.site-nav a[href="/work/"]')!.click();
    // Sample both sides of the interruption in one task, independent of the machine's frame rate.
    for (const a of strip.getAnimations()) a.currentTime = 350;
    const before = pose();
    document.querySelector<HTMLAnchorElement>('.site-nav a[href="/"]')!.click();
    return { before, after: pose() };
  });
  expect(frames.before.x).toBeLessThan(-1000);
  expect(frames.before.opacity).toBe(1);
  expect(frames.after.x).toBeCloseTo(frames.before.x, 0);
  expect(frames.after.opacity).toBe(frames.before.opacity);
  expect(frames.after.body).toBe('none');
  await expect(page).toHaveURL('/');
  await expect(page.locator('.band__still')).toHaveAttribute('data-page', 'home');
  await expect(page.locator('.band__transit')).toBeHidden();
});

test('pressing Home before the page swaps turns the strip back immediately', async ({ page }) => {
  await open(page);
  const result = await page.evaluate(() => {
    const strip = document.querySelector<HTMLElement>('.band__transit')!;
    document.querySelector<HTMLAnchorElement>('.site-nav a[href="/about/"]')!.click();
    for (const a of strip.getAnimations()) a.currentTime = 280;
    const x = () => new DOMMatrix(getComputedStyle(strip).transform).e;
    const before = x();
    document.querySelector<HTMLAnchorElement>('.site-nav a[href="/"]')!.click();
    const after = x();
    for (const a of strip.getAnimations()) a.finish();
    return { before, after, end: x() };
  });
  expect(result.before).toBeLessThan(-500);
  expect(result.after).toBeCloseTo(result.before, 0);
  expect(Math.abs(result.end)).toBeLessThan(Math.abs(result.before));
  await expect(page.locator('.band__transit')).toBeHidden();
  await expect(page).toHaveURL('/');
  await expect(page.locator('main')).toHaveAttribute('data-page', 'home');
});

test('a short page hands its anchored picture to the travelling strip after the full wash', async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 1024, height: 1200 });
  await page.evaluate(() => scrollTo({ top: 10000, behavior: 'instant' }));
  await page.waitForFunction(
    () => scrollY > 0 && Number(getComputedStyle(document.querySelector('.band-veil')!).opacity) > 0.85,
  );
  const { start, moved } = await page.evaluate(() => {
    const band = document.querySelector('.band')!.getBoundingClientRect();
    const still = document.querySelector('.band__still')!.getBoundingClientRect();
    const scale = new DOMMatrix(getComputedStyle(document.querySelector('.band')!).transform).a;
    document.querySelector<HTMLAnchorElement>('.site-nav a[href="/about/"]')!.click();
    const strip = document.querySelector('.band__transit')!;
    return { start: new DOMMatrix(getComputedStyle(strip).transform).e, moved: (still.left - band.left) / scale };
  });
  expect(Math.abs(start - moved)).toBeLessThan(1);
});

test('the live camera and first still use the same scale on short and wide screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const [width, height] of [
    [1200, 420],
    [1366, 620],
    [1440, 900],
    [1920, 1080],
    [3440, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    const { anchor, still } = await page.evaluate(() => ({
      anchor: document.querySelector('.band-anchor')!.getBoundingClientRect().width,
      still: document.querySelector('.band__part img')!.getBoundingClientRect().width,
    }));
    expect(anchor, `${width} × ${height}`).toBeCloseTo(still, 0);
  }
});

test('each Work visit restores its open essays, reading position and header focus independently', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 680 });
  await page.goto('/work/');
  await expect(page.locator('html')).toHaveAttribute('data-live', 'still');
  await page.evaluate(() => document.fonts.ready);
  const essay = page.locator('main details[id^="essay-"]').first();
  const journal = page.locator('.site-nav a[href="/writing/"]');
  const work = page.locator('.site-nav a[href="/work/"]');
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await essay.locator('summary').first().click();
  await expect(essay).toHaveJSProperty('open', true);
  const deep = await page.evaluate((y) => {
    scrollTo({ top: y, behavior: 'instant' });
    return scrollY;
  }, max + 500);
  expect(deep).toBeGreaterThan(max);
  await journal.click();
  await expect(page).toHaveURL('/writing/');
  await expect(page.locator('main h1')).toBeFocused();
  await work.click();
  await expect(page).toHaveURL('/work/');
  await expect(essay).toHaveJSProperty('open', false);
  await page.evaluate(() => scrollTo({ top: 700, behavior: 'instant' }));
  await page.goBack();
  await expect(page).toHaveURL('/writing/');
  await page.goBack();
  await expect(page).toHaveURL('/work/');
  await expect(essay).toHaveJSProperty('open', true);
  await expect(journal).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.site-nav a[href="/resume/"]')).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBeCloseTo(deep, 0);
  await page.goForward();
  await expect(page).toHaveURL('/writing/');
  await page.goForward();
  await expect(page).toHaveURL('/work/');
  await expect(essay).toHaveJSProperty('open', false);
  expect(await page.evaluate(() => scrollY)).toBeCloseTo(700, 0);
});

test('Save-Data keeps a header press direct and a later change can enable travel', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 680 });
  const transfers: string[] = [];
  const hover: string[] = [];
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/transit.webp')) transfers.push(path);
    if (path === '/about/' && req.headers().rsc) hover.push(path);
  });
  await page.addInitScript(() => {
    const state = Object.assign(new EventTarget(), { saveData: true, effectiveType: '4g' });
    Object.defineProperty(navigator, 'connection', { value: state, configurable: true });
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/controls-ready/);
  const about = page.locator('.site-nav a[href="/about/"]');
  await about.focus();
  await about.hover();
  await page.waitForTimeout(280);
  expect(hover).toEqual([]);
  await about.click();
  await expect(page.locator('main h1')).toHaveText('About');
  await expect(page.locator('.band__still')).toHaveAttribute('data-page', 'about');
  await expect(page.locator('.band__transit')).toHaveCount(0);
  expect(transfers).toEqual([]);
  await page.evaluate(() => {
    const state = (navigator as Navigator & { connection: EventTarget & { saveData: boolean } }).connection;
    state.saveData = false;
    state.dispatchEvent(new Event('change'));
  });
  await page.locator('.site-nav a[href="/writing/"]').focus();
  await expect(page.locator('.band__transit img')).toHaveCount(1);
  await expect.poll(() => transfers.length).toBe(1);
});

test('during a slow header change only the destination is pending and the reading page stays current', async ({
  page,
}) => {
  await page.goto('/?from=bookmarks');
  const current = page.locator('.site-nav a[aria-current]');
  const about = page.locator('.site-nav a[href="/about/"]');
  const busy = page.locator('.site-nav [aria-busy=true]');
  await expect(page.locator('html')).toHaveClass(/controls-ready/);
  await current.click();
  await expect(page).toHaveURL('/');
  await expect(busy).toHaveCount(0);
  let finish!: () => void;
  const release = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route(/\/about\//, async (route) => {
    await release;
    await route.continue();
  });
  try {
    await about.click();
    await expect(busy).toHaveAttribute('href', '/about/');
    await expect(current).toHaveAttribute('href', '/');
    await expect(page.locator('main')).toHaveAttribute('data-page', 'home');
    await expect(page.locator('main')).toHaveCSS('transform', 'none');
  } finally {
    finish();
  }
  await expect(current).toHaveAttribute('href', '/about/');
  await expect(busy).toHaveCount(0);
  await expect(page.locator('main h1')).toBeFocused();
});

// Hold the pan halfway across the phone, however long the page takes to arrive.
async function pausePhoneFlight(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about/');
  await page.locator('.band__transit img').evaluate((image: HTMLImageElement) => image.decode());
  const frames = await page.evaluate(async () => {
    const strip = document.querySelector('.band__transit')!;
    const image = strip.querySelector('img')!;
    const box = (el: Element) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { x, y, width, height };
    };
    // Sample the swap before the first frame of the new page can advance.
    const swap = new Promise<void>((resolve) => {
      const observer = new MutationObserver(() => {
        if (!document.querySelector('main[data-page="work"] h1')) return;
        observer.disconnect();
        resolve();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    document.querySelector<HTMLAnchorElement>('.site-nav a[href="/work/"]')!.click();
    const start = box(image);
    const animations = strip.getAnimations();
    const halfway = Math.max(...animations.map((a) => Number(a.effect!.getComputedTiming().endTime))) / 2;
    for (const a of animations) {
      a.pause();
      a.currentTime = halfway;
    }
    const before = box(image);
    await swap;
    const title = document.querySelector('main[data-page="work"] h1')!;
    // (what stands right under Work's name on a phone: its projects' names)
    const intro = document.querySelector('main[data-page="work"] nav[aria-label="Projects"]')!;
    // (the place's name is the scroll's while the painting moves: it is on its way with the strip, and the page's
    // own title, laid out where it will stand, is out of sight until it has come: styles/opening.css)
    const coming = [...document.querySelectorAll('.open-ride > span')].find((el) => el.textContent === 'Work');
    const seen = (el: Element) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return {
      start,
      before,
      after: box(image),
      title: box(title),
      intro: box(intro),
      visible: seen(image) && seen(intro) && (seen(title) || (!!coming && seen(coming))),
    };
  });
  expect(frames.before.x).toBeLessThan(frames.start.x);
  expect(frames.visible).toBe(true);
  return frames;
}

test('the phone waterline stays continuous as Work opens directly in its reading position', async ({ page }) => {
  const { before, after, title, intro } = await pausePhoneFlight(page);
  // About and Work share the same crop scale. Every point of the image, including the river, should stay put.
  expect(after.x).toBeCloseTo(before.x, 0);
  expect(after.y).toBeCloseTo(before.y, 0);
  expect(after.height).toBeCloseTo(before.height, 0);
  const strip = page.locator('.band__transit');
  await strip.evaluate((el) => {
    for (const a of el.getAnimations()) if (a.playState === 'paused') a.play();
  });
  await expect(strip).toBeHidden();
  await expect(page.locator('main h1')).toHaveCSS('opacity', '1');
  expect(await page.locator('main h1').boundingBox()).toEqual(title);
  expect(await page.locator('main nav[aria-label="Projects"]').boundingBox()).toEqual(intro);
});

test('turning the phone mid-pan drops the portrait flight and covers the wide frame', async ({ page }) => {
  await pausePhoneFlight(page);
  await page.setViewportSize({ width: 844, height: 390 });
  // The old pan is still paused, so it cannot reach its old endpoint and hide by itself.
  await expect(page.locator('.band__transit')).toBeHidden();
  const parts = page.locator('.band__still[data-page="work"] .band__part img');
  await expect(parts.first()).toBeVisible();
  const gap = await parts.evaluateAll(async (images: HTMLImageElement[]) => {
    await Promise.all(images.map((img) => img.decode()));
    const clip = document.querySelector('.band__clip')!.getBoundingClientRect();
    let edge = 0;
    let largest = 0;
    for (const img of images) {
      const { left, right, top, bottom } = img.getBoundingClientRect();
      largest = Math.max(largest, left - edge, top - clip.top, clip.bottom - bottom);
      edge = Math.max(edge, right);
    }
    return Math.max(largest, innerWidth - edge);
  });
  expect(gap).toBeLessThanOrEqual(1);
});

// Compare just the painting below the header. Downsample to ignore the difference in sharpness
// between the travelling strip and the full tile, but keep the positions of the mountains and river.
async function phonePainting(page: Page) {
  const { default: sharp } = await import('sharp');
  const clip = { x: 8, y: 110, width: 374, height: 130 };
  return sharp(await page.screenshot({ clip, scale: 'css' }))
    .resize(32, 12, { fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer();
}

const difference = (a: Buffer, b: Buffer) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;

const firstTile = (place: string) => `/scenes/band/${place}-phone-a.webp`;

async function expectPhoneTile(page: Page, place: string) {
  const image = page.locator(`.band__still[data-page="${place}"] .band__part img`).first();
  await expect(image).toBeVisible();
  await expect(page.locator('.band__transit')).toBeHidden();
  const path = await image.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    return new URL(img.currentSrc).pathname;
  });
  expect(path).toBe(firstTile(place));
}

test.describe('phone painting', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [from, to, place] of [
    ['/', '/work/', 'work'],
    ['/work/', '/', 'home'],
  ]) {
    test(`the strip never reveals the old page while the first ${place} tile is late`, async ({ page }) => {
      await page.goto(from);
      const strip = page.locator('.band__transit');
      await strip.locator('img').evaluate((img: HTMLImageElement) => img.decode());
      const target = (url: URL) => url.pathname === firstTile(place);
      let release!: () => void;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(target, async (route) => {
        await held;
        await route.continue();
      });
      let arrived: Buffer;
      try {
        await Promise.all([
          page.waitForRequest((request) => target(new URL(request.url()))),
          page.locator(`.site-nav a[href="${to}"]`).click(),
        ]);
        await expect(page.locator('main')).toHaveAttribute('data-page', place);
        await expect(strip).toHaveCSS('opacity', '1');
        // Keep the request pending past the old 1.5 s grace period after the pan.
        const exposed = await strip.evaluate(async (el) => {
          const until = performance.now() + 4350;
          do {
            await new Promise<number>(requestAnimationFrame);
            const style = getComputedStyle(el);
            if (!el.isConnected || style.visibility !== 'visible' || style.opacity !== '1') return true;
          } while (performance.now() < until);
          return false;
        });
        expect(exposed).toBe(false);
        arrived = await phonePainting(page);
      } finally {
        release();
      }
      await expectPhoneTile(page, place);
      expect(difference(arrived, await phonePainting(page))).toBeLessThan(6);
    });
  }

  test('a 503 keeps Work painted after the pan and on a reduced-motion reload, then recovers', async ({ page }) => {
    await page.goto('/');
    const strip = page.locator('.band__transit');
    await strip.locator('img').evaluate((img: HTMLImageElement) => img.decode());
    const target = (url: URL) => url.pathname === firstTile('work');
    await page.route(target, (route) => route.fulfill({ status: 503, body: '' }));
    await page.locator('.site-nav a[href="/work/"]').click();
    await expect(page).toHaveURL('/work/');
    const failed = page.locator('.band__still[data-page="work"]:not(.is-waiting) img').first();
    await expect(failed).toHaveJSProperty('naturalWidth', 0);
    await expect(failed).toHaveCSS('visibility', 'hidden');
    await expect(strip).toBeHidden();
    const afterPan = await phonePainting(page);

    // The first visit with motion off has no preloaded strip to cover a broken tile.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(failed).toHaveCSS('visibility', 'hidden');
    await expect(strip).toHaveCount(0);
    await expect.poll(async () => difference(await phonePainting(page), afterPan)).toBeLessThan(6);

    await page.unroute(target);
    await page.reload();
    await expectPhoneTile(page, 'work');
    expect(difference(afterPan, await phonePainting(page))).toBeLessThan(6);
  });
});

test('two Work and Résumé round trips change just the ink, without crossing Journal', async ({ page }) => {
  await open(page, '/work/');
  for (const place of ['resume', 'work', 'resume', 'work']) {
    const travel = await page.evaluate(async (target) => {
      const strip = document.querySelector<HTMLElement>('.band__transit')!;
      const from = document.querySelector('main')!.dataset.page;
      const samples: number[] = [];
      let bodyMoved = false;
      let fade = false;
      const observed = new Set<string>();
      const watch = new MutationObserver(() => {
        const leaving = document.querySelector<HTMLElement>('.band__departure');
        if (
          leaving &&
          leaving.dataset.from === from &&
          leaving
            .getAnimations()
            .some((a) => a.effect instanceof KeyframeEffect && a.effect.getKeyframes().some((f) => f.opacity === '0'))
        )
          fade = true;
      });
      watch.observe(strip.closest('.band-frame')!, { childList: true });
      document.querySelector<HTMLAnchorElement>('.site-nav a[href="/' + target + '/"]')!.click();
      const deadline = performance.now() + 5000;
      do {
        const main = document.querySelector('main')!;
        observed.add(main.dataset.page!);
        // (the page's words are in at once and never move; its title alone goes with the painting, and on a jump
        // this far it dissolves with it where it stands: opacity, never a transform)
        for (const node of [main, main.querySelector('h1')!]) {
          const s = getComputedStyle(node);
          if ((node === main && s.opacity !== '1') || s.transform !== 'none' || s.translate !== 'none')
            bodyMoved = true;
        }
        if (strip.classList.contains('is-flying')) samples.push(new DOMMatrix(getComputedStyle(strip).transform).e);
        await new Promise<void>((r) => requestAnimationFrame(() => r()));
      } while (
        (strip.classList.contains('is-flying') || document.querySelector('main')!.dataset.page !== target) &&
        performance.now() < deadline
      );
      watch.disconnect();
      return { from, bodyMoved, fade, samples, observed: [...observed] };
    }, place);
    expect(travel.observed).toEqual([travel.from, place]);
    expect(travel.bodyMoved).toBe(false);
    expect(travel.fade).toBe(true);
    expect(travel.samples.length).toBeGreaterThan(1);
    expect(Math.max(...travel.samples) - Math.min(...travel.samples)).toBeLessThan(1);
    await expect(page.locator('main h1')).toBeFocused();
    await expect(page.locator('.band__still')).toHaveAttribute('data-page', place);
    await expect(page.locator('.band__transit')).toBeHidden();
    await expect(page.locator('.band__departure')).toHaveCount(0);
  }
});

test('a direct jump carries the old mist with the mountain and ends on the full still in a single fade', async ({
  page,
}) => {
  await open(page);
  await page.setViewportSize({ width: 1512, height: 777 });
  await page.mouse.wheel(0, 295);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(295);
  const previous = await page.evaluate(() => {
    const host = document.querySelector('.band-frame')!;
    const watch = new MutationObserver(() => {
      const fade = host.querySelector('.band__departure')?.getAnimations()[0];
      if (!fade) return;
      watch.disconnect();
      fade.pause();
      fade.currentTime = Number(fade.effect!.getComputedTiming().duration) / 2;
    });
    watch.observe(host, { childList: true });
    const fog = document.querySelector('.band__mist')!;
    return {
      mist: fog.getBoundingClientRect().top,
      wash: getComputedStyle(fog).backgroundImage,
      ink: 1 - Number(getComputedStyle(document.querySelector('.band-veil')!).opacity),
    };
  });
  await page.locator('.site-nav a[href="/work/"]').click();
  await expect(page.locator('.band__still:not(.is-waiting)')).toHaveAttribute('data-page', 'work');
  const leaving = page.locator('.band__departure');
  await expect(leaving).toHaveCSS('opacity', '0.5');
  const retained = await leaving.evaluate((el) => {
    const layer = el.querySelector('.band__snapshot')!;
    const fog = layer.querySelector('.band__fog:last-child')!;
    return {
      mist: fog.getBoundingClientRect().top,
      wash: getComputedStyle(fog).backgroundImage,
      ink: Number(getComputedStyle(layer).opacity),
    };
  });
  expect(retained.mist).toBeCloseTo(previous.mist, 0);
  expect(retained.wash).toBe(previous.wash);
  expect(retained.ink).toBeCloseTo(previous.ink, 3);
  // With the fade held halfway the bridge is already the full painting.
  await expect(page.locator('.band__transit')).toHaveCSS('opacity', '0');
  await leaving.evaluate((el) => el.getAnimations()[0]!.finish());
  await expect(leaving).toHaveCount(0);
  await expect(page.locator('.band__transit')).toBeHidden();
});

test('reversing a dissolve holds the same amount of ink through the next route request', async ({ page }) => {
  await open(page, '/work/');
  const atSwap = await page.evaluate(async () => {
    const main = () => document.querySelector('main')!.dataset.page!;
    const previous = () => document.querySelector<HTMLElement>('.band__departure');
    const press = (path: string) =>
      document.querySelector<HTMLAnchorElement>('.site-nav a[href="' + path + '"]')!.click();
    const waitFor = (page: string) =>
      new Promise<HTMLElement>((resolve) => {
        function check() {
          const old = previous();
          if (main() !== page || !old) return;
          observer.disconnect();
          resolve(old);
        }
        const observer = new MutationObserver(check);
        observer.observe(document.body, { childList: true, subtree: true });
        check();
      });
    press('/resume/');
    const old = await waitFor('resume');
    const fade = old.getAnimations()[0]!;
    fade.pause();
    fade.currentTime = Number(fade.effect!.getComputedTiming().endTime) * 0.4;
    const before = Number(getComputedStyle(old).opacity);
    press('/work/');
    const held = previous();
    const pending = held && Number(getComputedStyle(held).opacity);
    const now = await waitFor('work');
    return { before, pending, after: 1 - Number(getComputedStyle(now).opacity) };
  });
  expect(atSwap.before).toBeGreaterThan(0.1);
  expect(atSwap.before).toBeLessThan(0.9);
  expect(atSwap.pending).toBeCloseTo(atSwap.before, 3);
  expect(atSwap.after).toBeCloseTo(atSwap.before, 2);
  await expect(page.locator('.band__departure')).toHaveCount(0);
  await expect(page.locator('main h1')).toBeFocused();
});
