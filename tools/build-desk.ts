/**
 * The detail of the seal on About. Use Chromium so the original inscription's displacement
 * filters keep the brush edge. The Journal drawing is served directly as a small local SVG.
 *
 *   node tools/build-desk.ts           rebuild the detail, no site server needed
 *   node tools/build-desk.ts --check   verify the committed files without a browser or image codec
 *
 * Set CHROME_PATH to select a particular Chromium binary. Different rasterizers can vary at the
 * edges, so review a new cut before accepting its accompanying build-desk.json.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { imageSize } from '../src/lib/image-size.ts';
import { flag, sha } from './lib.ts';

const DESK = new URL('../public/images/desk/', import.meta.url);
const MANIFEST = new URL('build-desk.json', import.meta.url);
const DETAIL = new URL('detail.webp', DESK);
const CROP = '10 538 108 108';

// The same SVG may be checked out with LF or CRLF. Hash and render the same normalized bytes.
const source = (file: URL) => Buffer.from(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));
const inscription = source(new URL('../public/inscriptions/home.svg', import.meta.url));

function entry(file: URL, original: Buffer, data: Buffer, width: number, height: number) {
  const size = imageSize(data);
  if (!size || data.toString('ascii', 8, 12) !== 'WEBP' || size.width !== width || size.height !== height) {
    throw new Error(`Expected a ${width} × ${height} WebP at ${file.pathname}`);
  }
  return { sourceSha256: sha(original), width, height, bytes: data.length, sha256: sha(data) };
}

function manifest(detail: Buffer) {
  return {
    detail: { viewBox: CROP, ...entry(DETAIL, inscription, detail, 280, 280) },
  };
}

/** Render just the 140 CSS px detail at 2×. No font, text, page code or network resource is used. */
async function crop() {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    chromiumSandbox: true,
    args: ['--hide-scrollbars'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 540, height: 920 }, deviceScaleFactor: 2 });
    await page.route('**/*', (route) => route.abort());
    const src = `data:image/svg+xml;base64,${inscription.toString('base64')}`;
    await page.setContent(`<style>body{margin:0}svg{display:block}</style>
      <svg width="140" height="140" viewBox="${CROP}"><image href="${src}" width="244" height="870"/></svg>`);
    await page.evaluate(
      () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    );
    return await page.screenshot({
      clip: { x: 0, y: 0, width: 140, height: 140 },
      scale: 'device',
      omitBackground: true,
    });
  } finally {
    await browser.close();
  }
}

async function build() {
  const { default: sharp } = await import('sharp');
  const png = await crop();
  const alpha = (await sharp(png).stats()).channels[3];
  if (!alpha || alpha.min !== 0 || alpha.max < 128) throw new Error('Missing ink or transparency in the detail');
  const detail = await sharp(png).webp({ lossless: true, effort: 5 }).toBuffer();
  const record = manifest(detail);
  writeFileSync(DETAIL, detail);
  writeFileSync(MANIFEST, JSON.stringify(record, null, 2) + '\n');
  console.log(`About artwork saved (detail ${detail.length} bytes)`);
}

if (process.argv.slice(2).some((arg) => arg !== '--check')) {
  throw new Error('Usage: node tools/build-desk.ts [--check]');
}
if (flag('--check')) {
  const expected = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const actual = manifest(readFileSync(DETAIL));
  if (!isDeepStrictEqual(expected, actual)) {
    throw new Error('About artwork or its sources changed. Review the files and run node tools/build-desk.ts');
  }
  console.log('About artwork is up to date');
} else {
  await build();
}
