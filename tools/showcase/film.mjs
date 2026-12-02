// Films ink-arcade's showcase: a few seconds of the sword flight, from this site's running preview (a QA build,
// where window.__flight steers the cultivator). Writes loop.webm (VP9), loop.mp4 (H.264, where Chrome can) and
// still.jpg (the film's first frame). No ffmpeg: Chrome's own MediaRecorder films the game's canvas.
//   node tools/showcase/film.mjs --out <dir>/ink-arcade/.showcase [--base http://localhost:3106] [--secs 8] [--kbps 1100]
// A film of another project is its own few lines of Playwright: open the thing, start a MediaRecorder on what
// moves, drive it, save the take. Keep what matters in the middle 70% of the width (docs/SHOWCASE.md).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const base = arg('base', 'http://localhost:3106');
if (!arg('out', '')) {
  console.error('usage: node tools/showcase/film.mjs --out <dir>/ink-arcade/.showcase [--base http://localhost:3106]');
  process.exit(2);
}
const out = path.resolve(arg('out', ''));
const secs = Number(arg('secs', 8));
const kbps = Number(arg('kbps', 1100));
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({
  viewport: { width: Number(arg('vw', 1440)), height: 900 },
  deviceScaleFactor: Number(arg('dpr', 1)),
});
const page = await ctx.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') console.log('  [console]', m.text().slice(0, 200));
});
await page.goto(`${base}/`, { waitUntil: 'load' });
await page.waitForTimeout(1500);
const fig = page.locator('[data-flight]');
await fig.scrollIntoViewIfNeeded();
await page.mouse.move(300, 300);
await page.mouse.move(340, 320);
await page.waitForSelector('[data-flight="on"]', { timeout: 20000 });
const canvas = fig.locator('canvas');
await canvas.scrollIntoViewIfNeeded();
await page.evaluate(() => {
  const c = document.querySelector('[data-flight] canvas');
  c.scrollIntoView({ block: 'center' });
});
await page.waitForTimeout(600);
const box = await canvas.boundingBox();
const meta = await page.evaluate(() => {
  const c = document.querySelector('[data-flight] canvas');
  return {
    css: [c.clientWidth, c.clientHeight],
    px: [c.width, c.height],
    qa: typeof window.__flight,
    state: window.__flight?.state?.() ?? null,
    types: [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/mp4;codecs=avc1.640028',
      'video/mp4;codecs=avc1.42E01F',
      'video/mp4',
    ].filter((t) => MediaRecorder.isTypeSupported(t)),
  };
});
console.log('canvas', JSON.stringify(box), JSON.stringify(meta));

// the flight: a slow figure through the picture, in the stage's CSS pixels (0..1 of its width and height)
const path01 = (t) => {
  // t: 0..1 over the take. Rises from the lower left, crosses the peaks, dips and climbs out to the right.
  // (kept inside the middle 70% of the width: a narrow sheet cuts a film's sides)
  const x = 0.2 + 0.6 * (0.5 - 0.5 * Math.cos(Math.PI * t));
  const y = 0.6 - 0.3 * Math.sin(Math.PI * 1.25 * t) - 0.05 * Math.sin(Math.PI * 5 * t);
  return [x, y];
};

async function take(mime, file) {
  // each take starts from the same place: reload, wake the game, settle
  const started = await page.evaluate(
    async ({ mime, secs, kbps }) => {
      const c = document.querySelector('[data-flight] canvas');
      const stream = c.captureStream(30);
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: kbps * 1000 });
      const chunks = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      window.__take = new Promise((resolve) => {
        rec.onstop = async () => {
          const blob = new Blob(chunks, { type: mime.split(';')[0] });
          const buf = new Uint8Array(await blob.arrayBuffer());
          let s = '';
          for (let i = 0; i < buf.length; i += 0x8000)
            s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
          resolve(btoa(s));
        };
      });
      rec.start(250);
      setTimeout(() => rec.stop(), secs * 1000);
      return true;
    },
    { mime, secs, kbps },
  );
  const t0 = Date.now();
  while (Date.now() - t0 < secs * 1000 + 150) {
    const t = Math.min(1, (Date.now() - t0) / (secs * 1000));
    const [fx, fy] = path01(t);
    if (meta.qa === 'object')
      await page.evaluate(([px, py]) => window.__flight.steer(px, py), [fx * box.width, fy * box.height]);
    else await page.mouse.move(box.x + fx * box.width, box.y + fy * box.height);
    await page.waitForTimeout(33);
  }
  const b64 = await page.evaluate(() => window.__take);
  const buf = Buffer.from(b64, 'base64');
  writeFileSync(path.join(out, file), buf);
  console.log(file, `${Math.round(buf.length / 1024)} KB`, started ? '' : '(not started)');
}

async function reset() {
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelector('[data-flight] canvas').scrollIntoView({ block: 'center' }));
  await page.mouse.move(300, 300);
  await page.mouse.move(340, 320);
  await page.waitForSelector('[data-flight="on"]', { timeout: 20000 });
  await page.waitForTimeout(500);
  // put the cultivator at the take's first point and let it arrive before filming
  const b = await page.locator('[data-flight] canvas').boundingBox();
  const [fx, fy] = path01(0);
  for (let i = 0; i < 45; i++) {
    if (meta.qa === 'object')
      await page.evaluate(([px, py]) => window.__flight.steer(px, py), [fx * b.width, fy * b.height]);
    else await page.mouse.move(b.x + fx * b.width, b.y + fy * b.height);
    await page.waitForTimeout(33);
  }
}

await reset();
// the still: the canvas as the take begins
{
  const b64 = await page.evaluate(
    () => document.querySelector('[data-flight] canvas').toDataURL('image/jpeg', 0.86).split(',')[1],
  );
  writeFileSync(path.join(out, 'still.jpg'), Buffer.from(b64, 'base64'));
  console.log('still.jpg', `${Math.round(Buffer.from(b64, 'base64').length / 1024)} KB`);
}
await take(
  meta.types.includes('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm;codecs=vp8',
  'loop.webm',
);
const mp4 = meta.types.find((t) => t.startsWith('video/mp4'));
if (mp4) {
  await reset();
  await take(mp4, 'loop.mp4');
} else console.log('no mp4 recorder in this Chrome: loop.webm only');
await browser.close();
