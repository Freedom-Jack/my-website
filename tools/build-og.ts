/**
 * Open Graph and Twitter cards, 1200 × 630 at 2×. Use the server-rendered page in its still mode:
 * the same wide painting, paper, fonts, calligraphy and seal as a first visit. No GPU or QA switches.
 * The caption stands in the mist at the foot of the painting. Keep it centred for square crops, with
 * the archive notice above a case title. Leave each post's own image to src/features/writing/card.
 *
 * With a local production or QA build on port 3100 and Playwright Chromium installed:
 *   npm run build:og
 *   npm run build:og -- --pages home,work-rag-assistant
 *   npm run build:og -- --preview <dir>                inspect a cut outside the repo
 *   npm run build:og -- --base http://127.0.0.1:3000  another server
 *   npm run build:og -- --check                        compare files, artwork and served titles without a browser
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Page } from '@playwright/test';
import sharp from 'sharp';
import { inscriptions } from '../content/inscriptions.ts';
import { ogScenes } from '../content/pages/og.ts';
import { work } from '../content/pages/work.ts';
import { site } from '../content/site.ts';
import band from '../public/scenes/band/manifest.json' with { type: 'json' };
import { imageSize } from '../src/lib/image-size.ts';
import { flag, opt, sha } from './lib.ts';

const ROOT = process.cwd();
const BASE = opt('--base', opt('--url', 'http://127.0.0.1:3100')).replace(/\/$/, '');
const PREVIEW = opt('--preview', '');
const ONLY = opt('--pages', '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const OUT_DIR = PREVIEW ? path.resolve(PREVIEW) : path.join(ROOT, 'public', 'og');
const MANIFEST = path.join(ROOT, 'public', 'og', 'manifest.json');

const CARD = { width: 1200, height: 630, dpr: 2 } as const;
/** Nothing that matters within this many px of the card's edges (previews crop). */
const SAFE = 60;
const QUALITY = 84;
const STABLE_MS = 350;

type Place = keyof typeof ogScenes;
interface Card {
  id: string;
  route: string;
  place: Place;
}

function cards(): Card[] {
  const pages = (['home', 'about', 'writing', 'contact', 'work', 'resume'] as const).map((id) => ({
    id,
    route: id === 'home' ? '/' : `/${id}/`,
    place: id,
  }));
  const cases = readdirSync(path.join(ROOT, 'content', 'work'))
    .filter((f) => f.endsWith('.mdx'))
    .sort()
    .map((f) => {
      const slug = f.slice(0, -4);
      return { id: `work-${slug}`, route: `/work/${slug}/`, place: 'case' as const };
    });
  return [...pages, ...cases];
}

// ------------------------------------------------------------------------------------------------ the page's words
/** Markup as the text a reader sees: tags and React's comment marks out, entities decoded, one space between words. */
const textOf = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;| /g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

interface Words {
  title: string;
  under: string;
  signature: string;
}

function pageHeading(place: Place, label: string | undefined) {
  return place === 'resume' ? site.name : label;
}

/** Use just the page heading and, for an old case, its archive label. No personal prose, role or results. */
function inscription(c: Card, html: string): Words {
  const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? '';
  const title = textOf(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
  if (!title || main.match(/^<main\b[^>]*\bdata-page="([^"]+)"/)?.[1] !== c.place)
    throw new Error(`${c.route}: missing page or heading`);
  const under = textOf(main.match(/<p\b[^>]*class="title__under(?:[ "][^>]*)?>([\s\S]*?)<\/p>/)?.[1] ?? '');
  if (c.place === 'case') {
    if (under !== `${work.archive.label} · ${work.archive.note}`)
      throw new Error(`${c.route}: missing archive warning`);
    return { title, under, signature: '' };
  }
  // The résumé opens with the person's name on screen and on paper. Its card keeps
  // the navigation label as its title and the name as the signature, just once.
  const label = c.place === 'home' ? site.name : site.nav.find((p) => p.href === c.route)?.label;
  const heading = pageHeading(c.place, label);
  if (!label || title !== heading)
    throw new Error(`${c.route}: expected the page heading "${heading}", got "${title}"`);
  return { title: label, under, signature: c.place === 'home' ? '' : site.name };
}

function altOf(c: Card, w: Words) {
  const label = c.place === 'case' ? [work.archive.label, w.title] : [w.title, w.signature];
  return `${label.filter(Boolean).join(' · ')}. ${ogScenes[c.place]}`;
}

const still = (place: Place) => `/scenes/band/${band.stills[place].wide.a.files[1]}`;

/** Hash source art separately so swapping a still or typeface also invalidates the card. */
function artwork(place: Place) {
  const files = ['public' + still(place), 'src/styles/svg/paper.svg', 'src/app/fonts/shippori-mincho-b1-500.woff2'];
  if (place === 'home') files.push('public' + inscriptions.lines.home.src);
  else if (place === 'case') files.push('src/app/fonts/hanken-grotesk.woff2');
  else files.push('src/components/ui/seal-shape.ts');
  return sha(
    files
      .map((f) => sha(/\.(svg|ts)$/.test(f) ? readFileSync(f, 'utf8').replaceAll('\r\n', '\n') : readFileSync(f)))
      .join(''),
  );
}

// The waterline is 0.44 of a cut's width. Leave the mountain room to rise above the title on Home.
// In the archive use a little more paper for the warning and two lines of the subject.
const CSS = `
body { overflow: hidden; }
.og-landscape {
  position: absolute;
  width: 100vw;
  height: auto;
  top: -255px;
  mask-image: linear-gradient(to bottom, black 70%, transparent 82%);
}
.og-caption {
  position: absolute;
  inset: auto 85px 85px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
  text-align: center;
}
.og-title {
  font: 500 88px/1.12 var(--font-ink);
  letter-spacing: -.047em;
  text-wrap: balance;
}
.og-signature {
  display: flex;
  align-items: center;
  gap: 14px;
  font: 500 37px/1.12 var(--font-ink);
  letter-spacing: -.03em;
  color: var(--ink-2);
}
.og-signature .seal { width: 38px; height: 38px; }
.og-home .og-title { font-size: 102px; }
.og-home .og-landscape { top: -218px; }
.og-home .og-caption { bottom: 93px; }
.og-home .inscription__art { position: absolute; top: 78px; left: 138px; height: 246px; width: auto; }
.og-resume .og-landscape { mask-image: linear-gradient(to bottom, black 67%, transparent 77%); }
.og-case .og-landscape { top: -288px; }
.og-case .og-title { font-size: 46px; line-height: 1.18; letter-spacing: -.035em; max-width: 616px; }
.og-case .og-caption strong {
  color: var(--indigo);
  font: 600 32px/1.2 var(--font-text);
  letter-spacing: .04em;
}
`;

/** Reuse the real image nodes. Page scripts stay disabled, so the preview cannot pick up a clock,
 * a review-only paragraph, a loading state, the QA panel or a later frame of the live painting. */
async function compose(page: Page, c: Card, w: Words) {
  const data = {
    css: CSS,
    place: c.place,
    words: w,
    expected: pageHeading(c.place, w.title),
    src: still(c.place),
    label: work.archive.label,
  };
  const out = await page.evaluate(async ({ css, place, words, expected, src, label }) => {
    const picture = document.querySelector<HTMLImageElement>('.band__still .band__part img');
    const heading = document.querySelector<HTMLElement>('main h1');
    if (!picture || new URL(picture.currentSrc).pathname !== src) throw new Error('Missing or unexpected painting');
    if (!heading || heading.innerText.replace(/\s+/g, ' ').trim() !== expected)
      throw new Error('The visible title differs from the served title');

    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    picture.className = 'og-landscape';
    picture.decoding = 'sync';
    const caption = document.createElement('div');
    caption.className = 'og-caption';
    // Keep the case heading's non-breaking compounds.
    const title = place === 'case' ? heading : document.createElement('div');
    title.className = 'og-title';
    if (place !== 'case') title.textContent = words.title;
    caption.append(title);

    const nodes: Element[] = [picture, caption];
    if (place === 'home') {
      const art = document.querySelector<HTMLImageElement>('main .inscription__art');
      if (!art) throw new Error('Missing calligraphy');
      nodes.push(art);
    } else if (place === 'case') {
      const warning = document.querySelector('main .title__under strong');
      if (warning?.textContent !== label) throw new Error('Missing archive label');
      caption.prepend(warning);
    } else {
      const defs = document.querySelector('.ink-defs');
      const seal = document.querySelector('.site-header__home .seal');
      if (!defs || !seal) throw new Error('Missing seal');
      const signature = document.createElement('span');
      signature.className = 'og-signature';
      signature.append(seal, words.signature);
      caption.append(signature);
      nodes.push(defs);
    }

    document.body.className = `og-${place}`;
    document.body.replaceChildren(...nodes);
    await Promise.all(Array.from(document.images, (img) => img.decode()));
    for (const line of caption.children) {
      const faces = await document.fonts.load(getComputedStyle(line).font, line.textContent);
      if (!faces.length) throw new Error('Missing site typeface');
    }
    await document.fonts.ready;

    // Include both text extents (descenders and line wraps) and the artwork in the safe-area check.
    const edges = [innerWidth, innerHeight, innerWidth, innerHeight];
    function measure(r: DOMRect, square: boolean) {
      if (!r.width || !r.height) throw new Error('Empty inscription');
      const inset = (innerWidth - innerHeight) / 2;
      if (square && (r.left < inset || innerWidth - r.right < inset))
        throw new Error('Caption would be cropped in a square preview');
      edges[0] = Math.min(edges[0]!, r.left);
      edges[1] = Math.min(edges[1]!, r.top);
      edges[2] = Math.min(edges[2]!, innerWidth - r.right);
      edges[3] = Math.min(edges[3]!, innerHeight - r.bottom);
    }
    for (const el of document.querySelectorAll('.og-caption > *, .inscription__art, .og-signature .seal')) {
      const square = !el.classList.contains('inscription__art');
      measure(el.getBoundingClientRect(), square);
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const r of range.getClientRects()) if (r.width && r.height) measure(r, square);
    }
    return edges;
  }, data);
  if (Math.min(...out) < SAFE)
    throw new Error(`${c.id}: inscription leaves the ${SAFE} px safe area (${out.join(', ')})`);
  return out.map(Math.floor);
}

async function capture(page: Page, c: Card) {
  const snapshot = () => page.screenshot({ type: 'png', scale: 'device' });
  let before = await snapshot();
  for (let attempt = 0; attempt < 5; attempt++) {
    await page.waitForTimeout(STABLE_MS);
    const after = await snapshot();
    if (sha(before) === sha(after))
      return sharp(after).jpeg({ quality: QUALITY, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
    before = after;
  }
  throw new Error(`${c.id}: the card kept changing between captures`);
}

interface Entry {
  file: string;
  width: number;
  height: number;
  alt: string;
  words: string;
  artwork: string;
  sha256: string;
}
interface Manifest {
  cards: Record<string, Entry>;
}

function readManifest(): Manifest {
  if (!existsSync(MANIFEST)) return { cards: {} };
  return JSON.parse(readFileSync(MANIFEST, 'utf8')) as Manifest;
}

function entry(c: Card, w: Words, bytes: Buffer): Entry {
  const size = imageSize(bytes);
  if (size?.width !== CARD.width * CARD.dpr || size.height !== CARD.height * CARD.dpr)
    throw new Error(`${c.id}: unexpected image size`);
  return {
    file: `${c.id}.jpg`,
    ...size,
    alt: altOf(c, w),
    words: sha(JSON.stringify(w)),
    artwork: artwork(c.place),
    sha256: sha(bytes),
  };
}

async function check(list: Card[]) {
  const m = readManifest();
  const problems: string[] = [];
  for (const c of list) {
    const saved = m.cards[c.id];
    const file = path.join(ROOT, 'public', 'og', `${c.id}.jpg`);
    if (!saved || !existsSync(file)) {
      problems.push(`${c.id}: missing card or manifest entry`);
      continue;
    }
    try {
      const response = await fetch(BASE + c.route);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const expected = entry(c, inscription(c, await response.text()), readFileSync(file));
      for (const key of Object.keys(expected) as (keyof Entry)[]) {
        if (saved[key] !== expected[key]) problems.push(`${c.id}: ${key} differs from the manifest`);
      }
    } catch (error) {
      problems.push(`${c.id}: ${error instanceof Error ? error.message : error}`);
    }
  }
  for (const id of Object.keys(m.cards)) if (!list.some((c) => c.id === id)) problems.push(`${id}: a card for no page`);
  if (problems.length) {
    throw new Error('The link previews are stale:\n  ' + problems.join('\n  '));
  }
  console.log(`The link previews are current (${list.length} cards).`);
}

async function cut(list: Card[]) {
  const m = readManifest();
  const images = new Map<string, Buffer>();
  const browser = await chromium.launch({ chromiumSandbox: true });
  try {
    const page = await browser.newPage({
      viewport: { width: CARD.width, height: CARD.height },
      deviceScaleFactor: CARD.dpr,
      reducedMotion: 'reduce',
      javaScriptEnabled: false,
    });
    for (const c of list) {
      const res = await page.goto(BASE + c.route, { waitUntil: 'load' });
      if (!res?.ok()) throw new Error(`${c.route}: HTTP ${res?.status()}`);
      const w = inscription(c, await res.text());
      const out = await compose(page, c, w);
      const bytes = await capture(page, c);
      const e = entry(c, w, bytes);
      images.set(e.file, bytes);
      m.cards[c.id] = e;
      console.log(`${e.file}: ${Math.round(bytes.length / 1024)} KB · clear of edges by ${out.join(', ')} px`);
    }
  } finally {
    await browser.close();
  }
  // Don't replace any card until all requested pages have passed their checks.
  await mkdir(OUT_DIR, { recursive: true });
  for (const [file, bytes] of images) await writeFile(path.join(OUT_DIR, file), bytes);
  if (PREVIEW) {
    console.log(`preview only: ${list.length} card(s) in ${OUT_DIR}; public/og and its manifest are as they were`);
    return;
  }
  const ordered: Manifest = {
    cards: Object.fromEntries(Object.entries(m.cards).sort(([a], [b]) => a.localeCompare(b))),
  };
  await writeFile(MANIFEST, JSON.stringify(ordered, null, 2) + '\n');
  console.log(`wrote ${path.relative(ROOT, MANIFEST)}`);
}

async function main() {
  if (flag('--preview') && (!PREVIEW || PREVIEW.startsWith('--') || !path.relative(OUT_DIR, path.dirname(MANIFEST))))
    throw new Error('--preview needs a directory away from public/og');
  const all = cards();
  if (flag('--check')) return check(all);
  const list = ONLY.length ? all.filter((c) => ONLY.includes(c.id)) : all;
  const unknown = ONLY.filter((id) => !all.some((c) => c.id === id));
  if (unknown.length)
    throw new Error(`no such page: ${unknown.join(', ')} (pages: ${all.map((c) => c.id).join(', ')})`);
  await cut(list);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
