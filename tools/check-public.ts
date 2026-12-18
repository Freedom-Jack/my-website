/**
 * Check what a local build serves, including its hydration data, initial JS and direct draft URLs.
 * Run against each build separately with Node 24. Never follow a redirect or fetch the canonical host.
 *
 *   node tools/check-public.ts --base http://127.0.0.1:3100/
 *   node tools/check-public.ts --base http://127.0.0.1:3100/ --qa
 */
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { journal } from '../content/journal.ts';
import { entries } from '../src/features/writing/journal.ts';
import { draftOnlyPictures } from '../src/lib/draft-pictures.ts';
import { casePage } from '../content/pages/case.ts';
import { work } from '../content/pages/work.ts';
import { site } from '../content/site.ts';
import { linesOf, type AskChunk } from '../src/features/ask/lines.ts';
import { mdxFiles } from '../tests/unit/frontmatter.ts';
import { sha } from './lib.ts';

const { values } = parseArgs({ options: { base: { type: 'string' }, qa: { type: 'boolean', default: false } } });
const base = new URL(values.base ?? 'http://127.0.0.1:3100/');
if (base.hostname === 'localhost') base.hostname = '127.0.0.1';
assert(
  base.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(base.hostname) && base.href === base.origin + '/',
  'Use an HTTP loopback origin, e.g. --base http://127.0.0.1:3100/',
);

async function get(path: string, status = 200, rsc = false) {
  // The App Router redirects an RSC request without its cache key.
  const url = new URL(rsc ? path + '?_rsc' : path, base);
  assert.equal(url.origin, base.origin, 'Refusing to leave the local server');
  const res = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
    headers: rsc ? { RSC: '1' } : {},
  });
  assert.equal(
    res.status,
    status,
    path + ' returned ' + res.status + (res.headers.has('location') ? ' to ' + res.headers.get('location') : ''),
  );
  if (rsc) assert(res.headers.get('content-type')?.includes('text/x-component'), path + ' did not return RSC');
  return res;
}

// Read the review copy from content even while checking a public server. This affects this process only.
process.env.NEXT_PUBLIC_INK_QA = '1';
const { inscriptions } = await import('../content/inscriptions.ts');
const { coverChoice, interests } = await import('../content/personal.ts');
const { about } = await import('../content/pages/about.ts');
const { contact } = await import('../content/pages/contact.ts');
const review = new Map<string, string[]>([
  ['/', [...inscriptions.lines.home.en, coverChoice, interests.replace(/[{}]/g, '')]],
  ['/about/', [...about.hello, about.outside.line, about.outside.game, about.outside.invite].filter(Boolean)],
  ['/contact/', contact.intro],
]);

// A draft can be a single word, even a label elsewhere on the site. Check its
// actual identity on every wire format and the complete set of rendered posts
// below. Distinct prose provides a second check for stray copies without an id.
const notesForReview = entries(journal, true).filter((post) => post.draft);
const draftIds = new Set(notesForReview.map((post) => post.id));
const approvedCopy = entries(journal).flatMap((post) => post.paragraphs);

const essays = mdxFiles('content/writing').map(({ slug, data }) => ({
  slug,
  href: '/writing/' + slug + '/',
  ...(data as { title: string; published: string; draft?: boolean }),
}));

const cases = mdxFiles('content/work').map(({ slug, data }) => ({
  href: '/work/' + slug + '/',
  ...(data as { title: string; org: string; summary: string; outcome: string; figure: { note: string } }),
}));
const archived = cases.flatMap((c) => [c.href, c.title]);
const drafts = essays.filter((e) => e.draft).flatMap((e) => [e.slug, e.title]);
const pages = new Map<string, string>();
const scripts = new Map<string, boolean>();
const issues = new Set<string>();
const check = (ok: boolean, message: string) => {
  if (!ok) issues.add(message);
};

const plain = (s: string) =>
  s
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/[‑‐]/g, '-')
    .replace(/\s+/g, ' ');
const noScripts = (s: string) => s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const textOf = (html: string) => plain(noScripts(html).replace(/<[^>]*>/g, ''));
const sampleProse = notesForReview
  .flatMap((post) => post.paragraphs)
  .map(plain)
  .filter((p) => !approvedCopy.some((copy) => plain(copy).includes(p)));
const professional =
  /Lead AI\/ML|AI Center of Excellence|Northstar|Stock Insight|briefbench|Logic Foundry|jobTitle|hasOccupation|worksFor|hasCredential|\/ask\/words\.json|\/resume\.json/i;

// Inspect the actual wire data. A server component may still serialize hidden text into client props.
function inspect(path: string, body: string, personal = false, previewHere?: string) {
  const text = plain(body);
  if (personal) check(!professional.test(text), path + ' contains professional data');
  if (!values.qa || previewHere !== '/writing/') {
    for (const [, id] of body.matchAll(/\bentry-([a-z0-9-]+)/g)) {
      check(!draftIds.has(id!), path + ' exposes Journal draft ' + id);
    }
    const blocks = new Set(
      [...noScripts(body).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => textOf(match[1]!)),
    );
    for (const p of sampleProse) {
      const copied = blocks.has(p) || (p.length >= 24 && text.includes(p));
      check(!copied, path + ' contains a draft Journal paragraph');
    }
  }
  for (const [page, words] of review) {
    if (values.qa && previewHere === page) continue;
    check(
      !words.some((s) => text.includes(plain(s)) || (body.includes('<main') && textOf(body).includes(plain(s)))),
      path + ' contains review copy from ' + page,
    );
  }
  check(!archived.some((s) => text.includes(s)), path + ' promotes an archived case');
  check(!drafts.some((s) => text.includes(s)), path + ' exposes an essay draft');
}

async function page(path: string, personal = false) {
  const raw = await (await get(path)).text();
  const html = noScripts(raw);
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert(main, path + ' has no main');
  pages.set(path, main);
  const people = [...raw.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, json]) => JSON.parse(json!))
    .filter((record) => record['@type'] === 'Person');
  assert.equal(people.length, 1, path + ' must describe the author once');
  assert.equal(people[0]['@id'], site.url + '/#person');
  check(
    Boolean(people[0].jobTitle && people[0].worksFor) === (path === '/resume/'),
    path + ' has the wrong author profile',
  );
  // Include canonical absolute links, which appear external when the tests run on loopback.
  for (const [, href] of html
    .replace(/<header class="site-header"[\s\S]*?<\/header>/, '')
    .matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)) {
    const target = new URL(href, new URL(path, base));
    if (target.origin === base.origin || target.origin === site.url)
      check(
        target.pathname === path || target.pathname === '/resume.json',
        path + ' links outside the header to ' + href,
      );
  }
  for (const [, src] of raw.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+\.js(?:\?[^"]*)?)"/g))
    scripts.set(src, personal || !!scripts.get(src));
  return raw;
}

for (const { href } of site.nav) {
  const personal = href !== '/work/' && href !== '/resume/';
  const raw = await page(href, personal);
  inspect(href, raw, personal, href);
  if (values.qa) inspect(href + ' head', raw.split('</head>')[0], personal);
  if (personal) inspect(href + ' RSC', await (await get(href, 200, true)).text(), true, href);
  for (const s of review.get(href) ?? [])
    check(textOf(pages.get(href)!).includes(plain(s)) === values.qa, href + ' review copy does not match build mode');
}

const journalPage = pages.get('/writing/')!;
const rendered = [...journalPage.matchAll(/<article\b[^>]*\bid="entry-([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/article>/g)];
assert.deepEqual(
  rendered.map(([, id, body]) => ({
    id,
    date: body!.match(/<time\b[^>]*datetime="([^"]+)"/i)?.[1],
    paragraphs: [...body!.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((match) => textOf(match[1]!)),
  })),
  entries(journal, values.qa).map(({ id, date, paragraphs }) => ({ id, date, paragraphs: paragraphs.map(plain) })),
  'Journal ids, order, dates and words must match this build',
);

const data = new Map<string, string>();
for (const path of [
  '/sitemap.xml',
  '/llms.txt',
  '/writing/feed.xml',
  '/writing/notes.json',
  '/ask/words.json',
  '/manifest.webmanifest',
  '/resume.json',
]) {
  const body = await (await get(path)).text();
  inspect(path, body, path === '/manifest.webmanifest');
  data.set(path, body);
}
const cv = JSON.parse(data.get('/resume.json')!);
type Publication = { url: string; name: string; releaseDate: string };
assert.deepEqual(
  cv.publications.map((p: Publication) => [p.url, p.name, p.releaseDate]).sort(),
  essays
    .filter((post) => !post.draft)
    .map((post) => [site.url + post.href, post.title, post.published])
    .sort(),
  'Only published writing belongs in JSON Resume',
);
const rss = data.get('/writing/feed.xml')!;
const notes = JSON.parse(data.get('/writing/notes.json')!);
assert.deepEqual(
  notes.journal,
  journal.filter((entry) => !entry.draft).sort((a, b) => b.date.localeCompare(a.date)),
);
for (const entry of journal)
  check(rss.includes('/writing/#entry-' + entry.id + '</link>') === !entry.draft, 'Feed entry ' + entry.id);
// A draft's picture stays out of an ordinary build: no page shows it and its own address leads nowhere.
for (const src of draftOnlyPictures()) {
  await get(src, values.qa ? 200 : 404);
  if (!values.qa) for (const [path, html] of pages) check(!html.includes(src), path + ' shows a draft picture');
}

const noindex = /<meta name="robots" content="[^"]*\bnoindex\b/;
for (const { href, slug, draft } of essays) {
  if (draft && !values.qa) {
    for (const path of [href, href + 'og.png']) await (await get(path, 404)).body?.cancel();
    continue;
  }
  const raw = await page(href);
  if (draft) {
    check(noindex.test(raw), href + ' draft must be noindex');
    check(!raw.includes('"BlogPosting"'), href + ' draft has publication metadata');
  } else {
    inspect(href, raw);
    for (const path of ['/sitemap.xml', '/llms.txt', '/writing/feed.xml'])
      check(data.get(path)!.includes(site.url + href), path + ' omits ' + href);
    check(pages.get('/work/')!.includes('id="essay-' + slug + '"'), 'Missing Work reader for ' + href);
  }
}

for (const { href, org, summary, outcome, figure } of cases) {
  const raw = await page(href);
  const main = pages.get(href)!;
  if (values.qa) {
    check(/<details\b(?![^>]*\bopen\b)[^>]*id="archive-draft"/.test(main), href + ' review draft should be closed');
  } else {
    // These data belong to the local review copy. Keeping a closed disclosure still sends the full text.
    const rsc = await (await get(href, 200, true)).text();
    const output = [textOf(main), plain(raw), plain(rsc)];
    for (const detail of [casePage.nda, 'archive-draft', org, summary, outcome, figure.note]) {
      check(!output.some((body) => body.includes(plain(detail))), href + ' exposes archived case data');
    }
    check(!/<(?:details|article)\b/.test(main), href + ' has an archived body');
  }
  check(noindex.test(raw), href + ' archive must be noindex');
  for (const key of ['og:title', 'twitter:title']) {
    const title = raw.match(new RegExp('<meta (?:name|property)="' + key + '" content="([^"]*)"'))?.[1];
    check(!!title?.includes(work.archive.label), href + ' missing archive label in ' + key);
  }
  check(textOf(main.split('<details')[0]).includes(work.archive.note), href + ' missing archive notice');
  for (const [, ld] of raw.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    inspect(href + ' JSON-LD', ld);
    check(!ld.includes('CreativeWork'), href + ' publishes claim metadata');
  }
}
assert(scripts.size, 'No initial scripts found');
for (const [src, personal] of scripts) inspect(src, await (await get(src)).text(), personal);
for (const kind of ['corpus', 'lineage', 'mask', 'eval']) {
  const path = '/craft/' + kind + '.json';
  const res = await get(path, values.qa ? 200 : 404);
  if (!values.qa) {
    check((await res.text()).trim() === '', path + ' served content outside review');
    continue;
  }
  check(!!res.headers.get('x-robots-tag')?.includes('noindex'), path + ' archive must be noindex');
  const body = await res.text();
  check(!drafts.some((s) => body.includes(s)), path + ' exposes an essay draft');
  check(JSON.parse(body).meta?.archive?.includes(work.archive.label), path + ' lacks an archive warning');
}

// Every retrievable quote must have a source on a visible page, even if the JSON claims a valid URL.
const { chunks, meta } = JSON.parse(data.get('/ask/words.json')!) as {
  chunks: AskChunk[];
  meta: { corpusHash: string };
};
const index = await (await get('/ask/index.json')).json();
const lines = linesOf(chunks);
assert.deepEqual(new Set(chunks.map((c) => c.href)), new Set(['/work/', '/resume/']));
assert.equal(meta.corpusHash, sha(chunks.map((c) => c.text).join('\n')).slice(0, 8));
assert.equal(index.corpusHash, meta.corpusHash, 'Rebuild the semantic index');
assert.equal(index.lines.length, lines.length);
for (const { chunk, text, anchor, n } of lines) {
  const source = pages.get(chunk.href)!;
  check(textOf(source).includes(plain(text)), chunk.href + ' missing quoted line ' + n + ' (' + chunk.id + ')');
  if (anchor) check(source.includes('id="' + anchor + '"'), chunk.href + ' missing anchor ' + anchor);
}

if (issues.size) throw new Error([...issues].join('\n'));
console.log(
  values.qa ? 'QA' : 'Public',
  'checks passed:',
  pages.size,
  'pages,',
  scripts.size,
  'scripts,',
  lines.length,
  'search lines.',
);
