/**
 * Optional visual reference for docs/SITE-90.md. Use an unchanged, ordinary A9 build.
 * Run from the project root with Node 24 and the project's Playwright Chromium.
 * node docs/replay-about.mjs [port]
 * Writes screenshots and measurements to a new temporary directory outside the checkout.
 */
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const port = Number(process.argv[2] ?? 3196);
assert(Number.isInteger(port) && port > 0 && port < 65536, 'Provide a loopback port.');
const origin = 'http://127.0.0.1:' + port;
const out = await mkdtemp(join(tmpdir(), 'about-a9-'));
console.log(out);
const rows = [];
const browser = await chromium.launch({ chromiumSandbox: true });
try {
  for (const [width, height] of [
    [390, 844],
    [320, 690],
    [1440, 900],
    [1512, 777],
    [768, 1024],
    [1280, 720],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: width < 600,
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    );
    const response = await page.goto(origin + '/about/');
    assert(response?.ok() && page.url() === origin + '/about/', 'Serve the ordinary A9 build on the selected port.');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(340);
    const image = (state) =>
      page.screenshot({ path: join(out, width + '-' + state + '.jpg'), type: 'jpeg', quality: 91 });
    const capture = async (state) => {
      const bounds = await page.evaluate(() => {
        const root = document.querySelector('#about-title')?.closest('header')?.parentElement;
        const p = root?.querySelector(':scope > div > p');
        const text = p?.firstChild;
        if (!text?.textContent.startsWith('Qijin reads both') || !root.querySelector('figure'))
          throw new Error('This trial needs the unmodified A9 About page in the ordinary build.');
        const range = document.createRange();
        range.setStart(text, 0);
        range.setEnd(text, text.textContent.indexOf('.') + 1);
        const { top, bottom } = range.getBoundingClientRect();
        return {
          top: Math.round(top),
          bottom: Math.round(bottom),
          paragraphBottom: Math.round(p.getBoundingClientRect().bottom),
          overflow: document.documentElement.scrollWidth - innerWidth,
          scroll: scrollY,
        };
      });
      rows.push({ width, height, state, ...bounds });
      await image(state);
    };
    await capture('a9');
    await page.evaluate(() => {
      const figure = document.querySelector('main figure');
      const copy = figure.nextElementSibling;
      if (!copy?.querySelector('#launch-artwork'))
        throw new Error('Capture the study before editing the A9 reading order.');
      figure.before(copy);
    });
    await capture('order');
    await page.evaluate(() => {
      const fig = document.querySelector('main figure'),
        copy = fig.previousElementSibling;
      copy.querySelector('details').remove();
      const root = fig.parentElement;
      root.classList.add('trial');
      copy.classList.add('story');
      fig.classList.add('detail');
      const style = document.createElement('style');
      style.textContent = [
        '.trial{grid-template-columns:46% 45%!important;align-items:start!important}',
        '.trial .story{margin-top:clamp(18px,2vw,25px);color:var(--ink-2);max-width:47ch;font-size:clamp(16px,1.25vw,18px);line-height:1.56}',
        '.trial .detail{margin:0 auto;max-width:25rem;width:100%}',
        '.trial .detail>div{width:100%}.trial .detail label>span:first-of-type{max-width:70px;margin-bottom:3px}',
        '.trial .detail label>span:nth-of-type(2){font-size:20px}.trial .detail label>span:nth-of-type(3){font-size:14px}',
        '.trial .detail legend{font-size:17px;max-width:26ch;margin:0 auto 20px}',
        '.trial .detail figcaption{font-size:16px;line-height:1.55;padding-top:16px;margin-top:15px}',
        '@media(max-width:42rem){.trial .story{padding:0;border:0;margin-top:18px}.trial .detail{padding-top:24px;margin-top:28px;border-top:1px solid var(--line)}.trial .detail legend{margin-bottom:14px;font-size:16px}.trial .detail figcaption{padding:0;border:0}.trial .detail label>span:first-of-type{max-width:58px}.trial .detail label>span:nth-of-type(2){font-size:18px}}',
        '@media(min-width:42.01rem) and (max-width:57rem){.trial .detail label>span:first-of-type{max-width:52px}.trial .detail legend{font-size:16px}}',
      ].join('');
      document.head.appendChild(style);
    });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(160);
    await capture('proposed');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(380);
    await image('reading');
    await page.locator('[data-reading-mark=xing]').check({ timeout: 5000 });
    await page.waitForTimeout(280);
    await image('xing');
    await page.close();
  }
  console.table(rows);
  await writeFile(join(out, 'measurements.json'), JSON.stringify(rows, null, 2) + '\n');
} finally {
  await browser.close();
}
