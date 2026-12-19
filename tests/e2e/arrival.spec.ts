import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { isSoftware, settle } from './support/pages';

/**
 * THE ARRIVAL: when a page comes, the painting must not change under the eye. The frame after the page is in is the
 * same picture as the frame before it, moved only as far as the painting was moving. This records every frame the
 * browser composites while a page arrives (from half a second before to a second after the painting comes to rest)
 * and compares each with the one before it inside the painting's box, the words of both pages left out.
 *
 * What the motion explains: each frame is first moved by the small shift that best lays it on the one before (a
 * camera still settling, the band easing to its waterline), and at a quarter of the resolution, so what is left is a
 * change of the picture itself. A step is a frame whose change stands well above the change of the frames around it
 * (FLOOR, RATIO). Before the fix the flicks measured 2.5 to 2.9 here against about 0.5 around them; now about 1.
 *
 * The live painting needs a hardware GPU: on a software rasteriser (CI's runners) the engine stays still and this is
 * skipped, so it is a check for a laptop, run on the QA build like the rest (README).
 */
const LAPTOP = { width: 1512, height: 777 };
const Q = 4; // CSS px a cell
const TOP = 58; // under the header's row
const FLOOR = 0.6;
const RATIO = 3.2;
const REASON = 'the picture flickers once when the page arrives';

interface Ink {
  stats(): { pending?: boolean; panning?: boolean; arriving?: boolean; held?: boolean; sweeping?: boolean };
}
type Rect = [number, number, number, number];
interface Arrival {
  /** When the new page was in (epoch ms), and when the painting had come to rest after it. */
  t: number;
  rest: number;
  frames: { ms: number; png: Buffer }[];
  mask: Rect[];
  bottom: number;
}

async function open(page: Page, path: string) {
  test.skip(await isSoftware(page), 'the live painting needs a hardware GPU');
  await page.addInitScript('window.__inkLive = true;');
  await page.goto(path);
  await settle(page);
  await expect(page.locator('html')).toHaveClass(/controls-ready/);
  await page.waitForFunction(
    () => {
      const ink = (window as unknown as { __ink?: Ink }).__ink;
      return !!ink && !ink.stats().pending && document.documentElement.dataset.plates === 'on';
    },
    null,
    { timeout: 30_000 },
  );
  await page.waitForTimeout(1500);
}

/** The page's words and pictures (their boxes, a little wider) and the band's foot. */
const layout = (page: Page) =>
  page.evaluate(() => {
    const rects: [number, number, number, number][] = [];
    const band = document.querySelector('.band')!.getBoundingClientRect();
    for (const el of document.querySelectorAll('main *, .site-header *')) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (!own && !/^(IMG|svg|PICTURE)$/i.test(el.tagName)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.top > band.bottom || r.bottom < 0) continue;
      rects.push([r.left - 8, r.top - 8, r.width + 16, r.height + 16]);
    }
    return { rects, bottom: band.bottom };
  });

/** Record the frames while `act` brings another page, until a second after the painting has come to rest. */
async function arrival(page: Page, act: () => Promise<void>): Promise<Arrival> {
  const before = await layout(page);
  await page.evaluate(() => {
    const w = window as unknown as { __ink?: Ink; __arrival: { t: number; moving: [number, boolean][] } };
    const now = () => performance.timeOrigin + performance.now();
    const first = document.querySelector('main')?.dataset.page;
    w.__arrival = { t: 0, moving: [] };
    // (the painting's state is read a frame at a time from the page's arrival on: nothing is added to the hand's frames)
    const tick = () => {
      const s = w.__ink?.stats();
      const flying = !!document.querySelector('.band__transit.is-flying');
      w.__arrival.moving.push([now(), flying || (!!s && !!(s.panning || s.arriving || s.held || s.sweeping))]);
      if (w.__arrival.moving.length < 600) requestAnimationFrame(tick);
    };
    new MutationObserver(() => {
      const p = document.querySelector('main')?.dataset.page;
      if (!p || p === first || w.__arrival.t) return;
      w.__arrival.t = now();
      tick();
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-page'] });
  });
  const cdp = await page.context().newCDPSession(page);
  const shots: { t: number; data: string }[] = [];
  cdp.on('Page.screencastFrame', (f) => {
    shots.push({ t: (f.metadata.timestamp ?? 0) * 1000, data: f.data });
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  await page.waitForTimeout(300);
  await act();
  await page.waitForFunction(() => (window as unknown as { __arrival: { t: number } }).__arrival.t > 0, null, {
    timeout: 10_000,
  });
  // (resting: nothing has moved for a while)
  await page.waitForFunction(
    () => {
      const m = (window as unknown as { __arrival: { t: number; moving: [number, boolean][] } }).__arrival;
      const last = m.moving.findLast(([, on]) => on) ?? m.moving[0];
      return !!last && m.moving[m.moving.length - 1]![0] - last[0] > 1200;
    },
    null,
    { timeout: 15_000 },
  );
  await cdp.send('Page.stopScreencast');
  await cdp.detach();
  const after = await layout(page);
  const { t, moving } = await page.evaluate(
    () => (window as unknown as { __arrival: { t: number; moving: [number, boolean][] } }).__arrival,
  );
  const rest = moving.find(([, on], i) => !on && moving.slice(i).every(([, o]) => !o))![0];
  return {
    t,
    rest,
    frames: shots
      .filter((s) => s.t >= t - 500 && s.t <= rest + 1000)
      .map((s) => ({ ms: s.t - t, png: Buffer.from(s.data, 'base64') })),
    mask: [...before.rects, ...after.rects],
    bottom: Math.min(before.bottom, after.bottom) - 4,
  };
}

/** Each frame's change from the one before, after the shift that best explains it (see the top of this file). */
async function changes(rec: Arrival) {
  const w = Math.floor(LAPTOP.width / Q);
  const h = Math.floor((rec.bottom - TOP) / Q);
  const keep: number[] = [];
  for (let y = 4; y < h - 5; y++)
    for (let x = 3; x < w - 4; x++) {
      const X = x * Q;
      const Y = TOP + y * Q;
      if (!rec.mask.some(([l, t, mw, mh]) => X < l + mw && X + Q > l && Y < t + mh && Y + Q > t)) keep.push(y * w + x);
    }
  // (a frame comes at the window's size or at its device pixels: it is read in CSS px either way)
  const cells = async (png: Buffer) => {
    const k = ((await sharp(png).metadata()).width ?? LAPTOP.width) / LAPTOP.width;
    const box = { left: 0, top: Math.round(TOP * k), width: Math.round(w * Q * k), height: Math.round(h * Q * k) };
    const raw = await sharp(png).extract(box).greyscale().resize(w, h, { kernel: 'linear' }).raw().toBuffer();
    return new Float32Array(raw);
  };
  const out: { ms: number; change: number }[] = [];
  let prev = await cells(rec.frames[0]!.png);
  for (const f of rec.frames.slice(1)) {
    const cur = await cells(f.png);
    let best = Infinity;
    for (let dy = -8; dy <= 8; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const fx = dx / Q - Math.floor(dx / Q);
        const fy = dy / Q - Math.floor(dy / Q);
        const o = Math.floor(dy / Q) * w + Math.floor(dx / Q);
        let s = 0;
        for (const i of keep) {
          const j = i + o;
          const v =
            (prev[j]! * (1 - fx) + prev[j + 1]! * fx) * (1 - fy) +
            (prev[j + w]! * (1 - fx) + prev[j + w + 1]! * fx) * fy;
          s += Math.abs(cur[i]! - v);
        }
        best = Math.min(best, s / keep.length);
      }
    out.push({ ms: Math.round(f.ms), change: +best.toFixed(2) });
    prev = cur;
  }
  return out;
}

/** The frames in [from, to] (ms from the page's arrival) that change more than the motion around them explains. */
function steps(list: { ms: number; change: number }[], from: number, to: number) {
  const median = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)] ?? 0;
  return list.filter((f, i) => {
    if (f.ms < from || f.ms > to) return false;
    const around = [...list.slice(Math.max(0, i - 3), i), ...list.slice(i + 1, i + 4)].map((g) => g.change);
    return f.change > Math.max(FLOOR, RATIO * median(around));
  });
}

/** A flick across the painting: the pointer laid on it first (its slight give settled), then a hand's quick pull. */
async function flick(page: Page) {
  const x = LAPTOP.width * 0.55;
  const y = LAPTOP.height * 0.34;
  await page.mouse.move(x, y);
  await page.waitForTimeout(700);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(x - 40 * i, y);
    await page.waitForTimeout(8);
  }
  await page.mouse.up();
}

const report = (list: { ms: number; change: number }[], rec: Arrival) =>
  `rest at ${Math.round(rec.rest - rec.t)} ms; ` + list.map((f) => `${f.ms}:${f.change}`).join(' ');

test.describe('a page arrives, and the painting does not flicker', () => {
  test.use({ viewport: LAPTOP, deviceScaleFactor: 2 });

  for (const [from, to] of [
    ['/', '/about/'],
    ['/about/', '/work/'],
    ['/work/', '/writing/'],
  ] as const) {
    test(`a flick from ${from} to ${to}: the frame after the page comes is the frame before it`, async ({ page }) => {
      test.setTimeout(90_000);
      await open(page, from);
      const rec = await arrival(page, () => flick(page));
      await expect(page).toHaveURL(new RegExp(`${to}$`));
      const list = await changes(rec);
      test.info().annotations.push({ type: 'frames', description: report(list, rec) });
      test.info().annotations.push({ type: 'frames', description: report(list, rec) });
      expect(steps(list, -500, rec.rest - rec.t - 20), `${REASON} (${report(list, rec)})`).toEqual([]);
    });
  }

  // Known, inside the engine (engine/index.ts, not this change's): while anything moves the stage is one combined
  // layer (`const single = moving`), at rest it is three, and the three are not the same picture as the one. So the
  // first frame at rest after any motion (a pull, a pressed name) changes the lake and the near ranges at once.
  test('a flick from /work/ to /writing/: nothing steps once the painting is at rest', async ({ page }) => {
    test.fail(true, 'the engine paints the stage as one layer in motion and three at rest (engine/index.ts)');
    test.setTimeout(90_000);
    await open(page, '/work/');
    const rec = await arrival(page, () => flick(page));
    const list = await changes(rec);
    test.info().annotations.push({ type: 'frames', description: report(list, rec) });
    const rest = rec.rest - rec.t;
    expect(steps(list, rest - 20, rest + 1000), `${REASON} (${report(list, rec)})`).toEqual([]);
  });

  test('a pressed far name from / to /resume/: once the dissolve is over, nothing steps', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, '/');
    // (a hand that rests on the name a moment, as a reader's does: the strip the dissolve is laid on is ready)
    await page.locator(".site-nav a[href='/resume/']").hover();
    await page.waitForTimeout(1200);
    const rec = await arrival(page, () => page.locator(".site-nav a[href='/resume/']").click());
    const list = await changes(rec);
    test.info().annotations.push({ type: 'frames', description: report(list, rec) });
    const rest = rec.rest - rec.t;
    expect(steps(list, rest - 20, rest + 1000), `${REASON} (${report(list, rec)})`).toEqual([]);
  });

  // Known, inside the engine: a pressed neighbour travels on the engine's own canvas, which keeps the old page's
  // height for a change under an eighth (engine/index.ts resize), so it is stretched into the new band until the
  // stage's plates come back at rest, and then the picture steps back to its own proportions.
  test('a pressed neighbour from / to /about/: the painting comes to rest without a step', async ({ page }) => {
    test.fail(true, "the engine keeps the old page's height for its canvas on a short move (engine/index.ts)");
    test.setTimeout(90_000);
    await open(page, '/');
    await page.mouse.move(LAPTOP.width * 0.5, 600);
    const rec = await arrival(page, () => page.locator(".site-nav a[href='/about/']").click());
    const list = await changes(rec);
    test.info().annotations.push({ type: 'frames', description: report(list, rec) });
    const rest = rec.rest - rec.t;
    expect(steps(list, rest - 200, rest + 1000), `${REASON} (${report(list, rec)})`).toEqual([]);
  });
});
