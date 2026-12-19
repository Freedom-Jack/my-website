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
 * (FLOOR, RATIO). Before the fix the flicks measured 2.5 to 2.9 here against about 0.5 around them; now about 1. Once
 * the painting had stopped, the stage then changed once more (1.2 to 2.7, the one layer it is painted as in motion
 * giving way to its three); now nothing changes there.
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
const SHIFTS = 'the painting shifts when the page arrives: each page has its own height of painting';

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
  /** The painting's height on the page it left and on the page that came (CSS px). */
  heights: [number, number];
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
    return { rects, bottom: band.bottom, height: band.height };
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
    heights: [before.height, after.height],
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

/**
 * A flick across the painting: the pointer laid on it first (its slight give settled), then a hand's quick pull, 320
 * px in 64 ms and let go at once. The moves are sent a few ms apart, so an idle machine takes them one by one as
 * before; and each carries the time the hand made it, so a busy machine that delivers them late, or several in one
 * frame as one move, still gives the law this flick (it once read such a flick as a hand at rest, and no page came).
 * The whole of it is shorter than the hand's last moves the law reads its speed over (pull.ts RECENT), so the press
 * and the last move always lie inside. `way`: -1 pulls the painting west (on to the next place), 1 east (back).
 */
async function flick(page: Page, way: -1 | 1 = -1) {
  const x = LAPTOP.width * (way < 0 ? 0.55 : 0.45);
  const y = LAPTOP.height * 0.34;
  await page.mouse.move(x, y);
  await page.waitForTimeout(700);
  const cdp = await page.context().newCDPSession(page);
  // (stamped a little in the past, so no event is dated after the moment it is sent)
  const t0 = Date.now() / 1000 - 0.1;
  const send = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', px: number, ms: number) =>
    cdp.send('Input.dispatchMouseEvent', {
      type,
      x: px,
      y,
      button: 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      clickCount: 1,
      timestamp: t0 + ms / 1000,
    });
  await send('mousePressed', x, 0);
  for (let i = 1; i <= 8; i++) {
    await send('mouseMoved', x + way * 40 * i, 8 * i);
    await page.waitForTimeout(8);
  }
  await send('mouseReleased', x + way * 320, 68);
  await cdp.detach();
}

/**
 * How far the painting itself moved between two frames, in CSS px across (east) and down, with nothing lined up
 * first: the shift that best lays the second frame on the first, sought over a wide reach (in steps of 4 px, then to
 * the pixel), the page's words left out; and how much of the change that shift leaves, against none.
 */
async function moved(rec: Arrival, a: Buffer, b: Buffer) {
  const G = 2; // CSS px a cell
  const w = Math.floor(LAPTOP.width / G);
  const h = Math.floor((rec.bottom - TOP) / G);
  const grid = async (png: Buffer) => {
    const k = ((await sharp(png).metadata()).width ?? LAPTOP.width) / LAPTOP.width;
    const box = { left: 0, top: Math.round(TOP * k), width: Math.round(w * G * k), height: Math.round(h * G * k) };
    const raw = await sharp(png).extract(box).greyscale().resize(w, h, { kernel: 'linear' }).raw().toBuffer();
    return new Float32Array(raw);
  };
  const [A, B] = [await grid(a), await grid(b)];
  const words = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = x * G;
      const Y = TOP + y * G;
      if (rec.mask.some(([l, t, mw, mh]) => X < l + mw && X + G > l && Y < t + mh && Y + G > t)) words[y * w + x] = 1;
    }
  const REACH = { x: 32, y: 64 };
  const mx = REACH.x / G + 2;
  const my = REACH.y / G + 2;
  // (the second frame at p against the first at p less the shift, wherever neither has words)
  const left = (dx: number, dy: number, stride: number) => {
    const ox = Math.floor(-dx / G);
    const oy = Math.floor(-dy / G);
    const tx = -dx / G - ox;
    const ty = -dy / G - oy;
    let s = 0;
    let n = 0;
    for (let y = my; y < h - my; y += stride)
      for (let x = mx; x < w - mx; x += stride) {
        const i = y * w + x;
        const j = i + oy * w + ox;
        if (words[i] || words[j] || words[j + w + 1]) continue;
        const v = (A[j]! * (1 - tx) + A[j + 1]! * tx) * (1 - ty) + (A[j + w]! * (1 - tx) + A[j + w + 1]! * tx) * ty;
        s += Math.abs(B[i]! - v);
        n++;
      }
    return n ? s / n : Infinity;
  };
  let best = { dx: 0, dy: 0, change: Infinity };
  for (let dy = -REACH.y; dy <= REACH.y; dy += 4)
    for (let dx = -REACH.x; dx <= REACH.x; dx += 4) {
      const change = left(dx, dy, 2);
      if (change < best.change) best = { dx, dy, change };
    }
  const coarse = best;
  best = { dx: 0, dy: 0, change: Infinity };
  for (let dy = coarse.dy - 3; dy <= coarse.dy + 3; dy++)
    for (let dx = coarse.dx - 3; dx <= coarse.dx + 3; dx++) {
      const change = left(dx, dy, 1);
      if (change < best.change) best = { dx, dy, change };
    }
  return { dx: best.dx, dy: best.dy, left: +best.change.toFixed(2), still: +left(0, 0, 1).toFixed(2) };
}

const report = (list: { ms: number; change: number }[], rec: Arrival) =>
  `rest at ${Math.round(rec.rest - rec.t)} ms; ` + list.map((f) => `${f.ms}:${f.change}`).join(' ');

test.describe('a page arrives, and the painting does not flicker', () => {
  test.use({ viewport: LAPTOP, deviceScaleFactor: 2 });
  // (one recording at a time: four painting and recording at once on one GPU fall behind, and their frames show
  // steps no reader's single window has)
  test.describe.configure({ mode: 'default' });

  for (const [from, to] of [
    ['/', '/about/'],
    ['/about/', '/work/'],
    ['/work/', '/writing/'],
    // (and back to Home, where the piece under the painting is written once the painting rests: tests/e2e/written.spec.ts)
    ['/about/', '/'],
  ] as const) {
    // (and once the painting is at rest nothing steps: under the hand the stage is painted as it is at rest, its three
    // layers on their plates (engine/index.ts `single`), so the picture the hand lets go of is the one that stays)
    test(`a flick from ${from} to ${to}: the frame after the page comes is the frame before it, and it stays`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await open(page, from);
      const rec = await arrival(page, () => flick(page, to === '/' ? 1 : -1));
      await expect(page).toHaveURL(new RegExp(`^https?://[^/]+${to}$`));
      const list = await changes(rec);
      test.info().annotations.push({ type: 'frames', description: report(list, rec) });
      const rest = rec.rest - rec.t;
      expect(steps(list, -500, rest - 20), `${REASON} (${report(list, rec)})`).toEqual([]);
      expect(
        steps(list, rest - 20, rest + 1000),
        `the picture changes once the painting is at rest (${report(list, rec)})`,
      ).toEqual([]);
    });
  }

  // His word (2026-12-19), once the second painting had gone: "it still changes, a small shift". Each page gives the
  // painting its own height (styles/tokens.css, --band-target-*), so between two of them the painting moves as the page
  // comes in. Measured here as the painting's own shift, frames not lined up first, from the last frame before the
  // page is in to the frame a second after it is at rest, and held to its move down. Across, it always goes on the last
  // few pixels as it was going (pull.ts THE TAIL: the law seats it up to NEAR short, about 4 px here), which is no
  // shift. Toward a shorter painting the band is carried up to the new line during the travel, so nothing moves down
  // once the page is in (0 px); toward a taller one the page comes first and the painting then eases down to its line
  // (36 px from Work to the Journal). Expected to fail there, until the pages share one opening.
  for (const [from, to] of [
    ['/', '/about/'],
    ['/about/', '/work/'],
    ['/work/', '/writing/'],
    // (and back to Home, where the piece under the painting is written once the painting rests: tests/e2e/written.spec.ts)
    ['/about/', '/'],
  ] as const) {
    test(`a flick from ${from} to ${to}: the painting does not move as the page comes in`, async ({ page }) => {
      test.setTimeout(90_000);
      await open(page, from);
      const rec = await arrival(page, () => flick(page, to === '/' ? 1 : -1));
      await expect(page).toHaveURL(new RegExp(`^https?://[^/]+${to}$`));
      const [was, now] = rec.heights;
      test.fail(now > was + 1, SHIFTS);
      const last = rec.frames.findLast((f) => f.ms < 0)!;
      const m = await moved(rec, last.png, rec.frames[rec.frames.length - 1]!.png);
      const said =
        `painting ${Math.round(was)} px tall, then ${Math.round(now)} px; it moved ${m.dx} px across and ${m.dy} px ` +
        `down (change ${m.still} with no shift, ${m.left} after it)`;
      test.info().annotations.push({ type: 'shift', description: said });
      expect(Math.abs(m.dy), said).toBeLessThanOrEqual(1);
    });
  }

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

  // Known, inside the engine: a pressed neighbour travels on the engine's own canvas (a pan takes the plates down), as
  // one combined layer; at rest the plates come back with the three layers, which are not quite the same picture, so
  // the first frame at rest changes the lake and the near ranges at once (about 2.7 here; it was about 8 while that
  // canvas also kept the old page's height, which a page change no longer does: engine/index.ts rebind)
  test('a pressed neighbour from / to /about/: the painting comes to rest without a step', async ({ page }) => {
    test.fail(
      true,
      'the engine paints a pan as one layer on its own canvas and the stage at rest on its plates (engine/index.ts)',
    );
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
