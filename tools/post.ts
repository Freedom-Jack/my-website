/**
 * The note's helpers, for the /post skill (.claude/skills/post) or by hand. A note is one file,
 * content/writing/<slug>.mdx (CONTENT.md); these do the rest of the chores around it.
 *
 *   node tools/post.ts commits [--since 2026-11-20] [--repos briefbench,my-website]
 *       What he has committed lately, repository by repository: his clones under ~/Personal/Projects and his
 *       repositories on GitHub (through `gh`). Since the newest note on the live site unless --since. Public
 *       repositories only, unless --repos names a private one. The raw material of a note, never its words.
 *
 *   node tools/post.ts figure <picture.png|jpg|webp | drawing.html> <slug> [--name figure.webp] [--size 1200x660]
 *       Makes a note's figure: public/writing/<slug>/<name>, a WebP at most 2400 px wide. A picture is resized; an
 *       HTML drawing (a chart, a diagram, written in the site's own fonts and colours) is drawn by Chrome at
 *       --size, twice the pixels.
 *
 *   node tools/post.ts check <slug>
 *       The note against the house rules for a short note: five short paragraphs at most, its length, its line, the
 *       hard rules (no phone, no address, no Chinese text), its figure. Then run the content tests.
 *
 *   node tools/post.ts linkedin <slug> [--out ~/Downloads/note-<n>-<slug>]
 *       The same note for LinkedIn: its words as LinkedIn shows them (plain text, the paragraphs kept, links taken
 *       out to the first comment), copied to the clipboard; its slides (tools/slides.ts: the note unrolled as one
 *       handscroll, cut into pages of 1080 x 1350) as PNGs and as the PDF a document post takes, saved together and
 *       shown in Finder; the first comment, with the note's address, printed. No server needed: Chrome draws the
 *       slides from the note's file.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { parse } from 'yaml';
import { writing } from '../content/pages/writing.ts';
import { site } from '../content/site.ts';
import { CJK, findBreaches } from '../src/lib/compliance.ts';
import { opt } from './lib.ts';
import { PAGE, slidesHtml, type SlideNote } from './slides.ts';

const ROOT = process.cwd();
const NOTES = path.join(ROOT, 'content', 'writing');
const OWNER = 'Freedom-Jack';
const [cmd, ...rest] = process.argv.slice(2);
const positional = rest.filter((a, i) => !a.startsWith('--') && !rest[i - 1]?.startsWith('--'));

/** A short note: at most this many paragraphs and about this many words. */
const PARAGRAPHS = 5;
const WORDS = 220;
/** LinkedIn's limit for a post. */
const LINKEDIN_MAX = 3000;

function die(msg: string): never {
  console.error(`post: ${msg}`);
  process.exit(1);
}

interface Commit {
  sha: string;
  date: string;
  subject: string;
  files: number;
  added: number;
  removed: number;
}
interface Front {
  title: string;
  published: string;
  description: string;
  draft?: boolean;
  topic?: string;
  from?: { repo: string; commits?: Commit[] };
  figure?: { file: string; alt: string };
  tally?: SlideNote['tally'];
  slides?: SlideNote['slides'];
  keywords?: string[];
}

function readNote(slug: string): { front: Front; body: string } {
  const file = path.join(NOTES, `${slug}.mdx`);
  if (!existsSync(file)) die(`no note at content/writing/${slug}.mdx`);
  const m = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) die(`content/writing/${slug}.mdx has no front matter`);
  return { front: parse(m[1]!) as Front, body: m[2]!.trim() };
}

/** Every note's front matter, by slug. */
function allFronts(): { slug: string; front: Front }[] {
  return readdirSync(NOTES)
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => ({ slug: f.slice(0, -4), front: readNote(f.slice(0, -4)).front }));
}

/** The note's number in the series (the site's own rule: live notes by date, drafts after them). */
function numberOf(slug: string): number {
  const all = allFronts().sort(
    (a, b) =>
      Number(Boolean(a.front.draft)) - Number(Boolean(b.front.draft)) ||
      String(a.front.published).localeCompare(String(b.front.published)) ||
      a.slug.localeCompare(b.slug),
  );
  return all.findIndex((n) => n.slug === slug) + 1;
}

/** The body as plain paragraphs (Markdown and MDX taken out), and the addresses its links pointed to. */
function plain(body: string): { paragraphs: string[]; links: string[] } {
  const links: string[] = [];
  const text = body
    .replace(/<Quote[^>]*cite="([^"]+)"[^>]*>([\s\S]*?)<\/Quote>/g, (_, cite: string, q: string) => {
      links.push(cite);
      return `“${q.trim()}”`;
    })
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t: string, url: string) => {
      links.push(url);
      return t;
    })
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^\w])_([^_]+)_(?=[^\w]|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ');
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\n(?!• )/g, ' ').trim())
    .filter(Boolean);
  return { paragraphs, links: [...new Set(links)] };
}

const run = (file: string, args: string[], cwd?: string) =>
  execFileSync(file, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// ------------------------------------------------------------------------------------------------- commits
async function commits() {
  const live = allFronts().filter((n) => !n.front.draft);
  const newest = live
    .map((n) => String(n.front.published))
    .sort()
    .at(-1);
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const since = opt('--since', newest && newest > weekAgo ? newest : weekAgo);
  const named = opt('--repos', '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // his repositories on GitHub: which are public, which were pushed since
  let remote: { name: string; visibility: string; pushedAt: string; isFork: boolean }[] = [];
  try {
    remote = JSON.parse(
      run('gh', ['repo', 'list', OWNER, '--limit', '200', '--json', 'name,visibility,pushedAt,isFork']),
    ) as typeof remote;
  } catch {
    console.log('(gh is not signed in: only the clones on this machine are read)\n');
  }
  const visibility = new Map(remote.map((r) => [r.name, r.visibility.toLowerCase()]));

  // his clones on this machine
  const home = path.join(os.homedir(), 'Personal', 'Projects');
  const clones = new Map<string, string>();
  if (existsSync(home))
    for (const d of readdirSync(home)) {
      const dir = path.join(home, d);
      if (!existsSync(path.join(dir, '.git'))) continue;
      try {
        const url = run('git', ['remote', 'get-url', 'origin'], dir);
        const m = url.match(new RegExp(`github\\.com[:/]${OWNER}/([^/.]+)`));
        if (m) clones.set(m[1]!, dir);
      } catch {
        // a clone without an origin is not his published work
      }
    }

  const names = new Set([
    ...clones.keys(),
    ...remote.filter((r) => !r.isFork && r.pushedAt.slice(0, 10) >= since).map((r) => r.name),
  ]);
  console.log(`Commits since ${since}${named.length ? `, in ${named.join(', ')}` : ''}:\n`);
  for (const name of [...names].sort()) {
    if (named.length && !named.includes(name)) continue;
    const vis = visibility.get(name) ?? 'unknown';
    if (vis !== 'public' && !named.includes(name)) {
      console.log(`== ${name} (${vis}: skipped; name it with --repos to read it)\n`);
      continue;
    }
    let log = '';
    const dir = clones.get(name);
    if (dir) {
      log = run(
        'git',
        [
          'log',
          '--all',
          `--since=${since}`,
          '--no-merges',
          '--date=short',
          '--format=%H %ad %s%n%b%n---',
          '--shortstat',
        ],
        dir,
      );
    } else {
      try {
        const list = JSON.parse(
          run('gh', ['api', `repos/${OWNER}/${name}/commits?since=${since}T00:00:00Z&per_page=100`]),
        ) as { sha: string; commit: { message: string; author: { date: string } } }[];
        log = list
          .filter((c) => !c.commit.message.startsWith('Merge '))
          .map((c) => `${c.sha} ${c.commit.author.date.slice(0, 10)} ${c.commit.message}\n---`)
          .join('\n');
      } catch {
        log = '(could not read its commits)';
      }
    }
    if (!log.trim()) continue;
    console.log(`== ${name} (${vis}${dir ? `, clone at ${dir}` : ''})\n${log.replace(/\n{3,}/g, '\n\n')}\n`);
  }
}

// -------------------------------------------------------------------------------------------------- figure
/** What a drawing may use: the site's two faces and its colours (styles/tokens.css). The seal's red is the seal's
 *  alone, so it is not here. */
const FONTS = path.join(ROOT, 'src', 'app', 'fonts');
const HOUSE = `
@font-face { font-family: Ink; src: url('file://${FONTS}/shippori-mincho-b1-500.woff2') format('woff2'); font-weight: 500; }
@font-face { font-family: Text; src: url('file://${FONTS}/hanken-grotesk.woff2') format('woff2'); font-weight: 400 700; }
:root {
  --paper: #f6f7f5; --ink: #0c151c; --ink-2: #2b3941; --ink-3: #4b5b64; --ink-4: #8a9aa3;
  --line: rgb(12 21 28 / 0.14); --azure: #2e79b0; --azure-wash: rgb(46 121 176 / 0.55); --indigo: #244a63;
  --jade: #1c7d82;
}
html, body { margin: 0; background: var(--paper); color: var(--ink); font-family: Text; }
`;

async function figure() {
  const [src, slug] = positional;
  if (!src || !slug) die('figure <picture or drawing.html> <slug> [--name figure.webp] [--size 1200x660]');
  const name = opt('--name', 'figure.webp');
  if (!/^[\w.-]+\.webp$/.test(name)) die('--name must be a .webp file name');
  const outDir = path.join(ROOT, 'public', 'writing', slug);
  mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, name);
  let png: Buffer;
  if (src.endsWith('.html')) {
    const [w, h] = opt('--size', '1200x660').split('x').map(Number) as [number, number];
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await page.goto(`file://${path.resolve(src)}`);
    // the house style, so a drawing only names it: font-family Ink or Text, var(--ink) and the rest
    await page.addStyleTag({ content: HOUSE });
    await page.evaluate(() => document.fonts.ready);
    png = await page.screenshot();
    await browser.close();
  } else {
    png = readFileSync(src);
  }
  const img = sharp(png).resize({ width: 2400, withoutEnlargement: true });
  await img.webp({ quality: 86 }).toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`${path.relative(ROOT, out)}: ${meta.width} × ${meta.height}`);
  if ((meta.width ?? 0) < 860) console.log('  too narrow for the card (860 px at least): use a larger picture');
  console.log(`  in its front matter:\n  figure:\n    file: ${name}\n    alt: <what it shows, in a sentence>`);
}

// --------------------------------------------------------------------------------------------------- check
function check() {
  const [slug] = positional;
  if (!slug) die('check <slug>');
  const { front, body } = readNote(slug);
  const { paragraphs } = plain(body);
  const words = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  const problems: string[] = [];
  const notes: string[] = [];
  if (!front.title) problems.push('no title');
  if (String(front.title).length > 60)
    notes.push(`the title is ${String(front.title).length} characters: under 60 reads at a glance on the card`);
  if (!front.description) problems.push('no description (its one line, on the card)');
  if (String(front.description).length > 160) problems.push('the description is over 160 characters');
  if (paragraphs.length > PARAGRAPHS)
    notes.push(`${paragraphs.length} paragraphs: a short note is ${PARAGRAPHS} at most`);
  if (words > WORDS)
    notes.push(`${words} words: a short note is about ${WORDS} at most (Writing shows it whole up to 280)`);
  const raw = readFileSync(path.join(NOTES, `${slug}.mdx`), 'utf8');
  for (const b of findBreaches(raw)) problems.push(`hard rule: ${JSON.stringify(b)}`);
  if (CJK.test(raw)) problems.push('Chinese text: the site carries Chinese only as drawings');
  if (front.figure) {
    const f = path.join(ROOT, 'public', 'writing', slug, front.figure.file);
    if (!existsSync(f)) problems.push(`its figure is missing: ${path.relative(ROOT, f)}`);
    if (!front.figure.alt) problems.push('its figure has no alt text');
  } else if (!front.tally)
    notes.push('no figure and no tally: a picture of the work, or a count drawn, is what stops a reader in a feed');
  // its seals: each commit as git has it, where his clone is on this machine
  const clone = front.from && path.join(os.homedir(), 'Personal', 'Projects', front.from.repo);
  for (const c of front.from?.commits ?? []) {
    if (!clone || !existsSync(path.join(clone, '.git'))) {
      notes.push(`no clone of ${front.from!.repo} here: commit ${String(c.sha).slice(0, 7)} not checked against git`);
      continue;
    }
    try {
      const [date, ...subject] = run('git', ['show', '-s', '--format=%ad %s', '--date=short', c.sha], clone).split(' ');
      const stat = run('git', ['show', '--shortstat', '--format=', c.sha], clone);
      const num = (re: RegExp) => Number(re.exec(stat)?.[1] ?? 0);
      const seen = {
        date,
        subject: subject.join(' '),
        files: num(/(\d+) files? changed/),
        added: num(/(\d+) insertion/),
        removed: num(/(\d+) deletion/),
      };
      for (const [k, v] of Object.entries(seen))
        if (String(c[k as keyof Commit]) !== String(v))
          problems.push(`commit ${c.sha.slice(0, 7)}: its ${k} is "${String(c[k as keyof Commit])}", git says "${v}"`);
    } catch {
      problems.push(`commit ${String(c.sha).slice(0, 7)} is not in ${clone}`);
    }
  }
  if (front.draft) notes.push('a draft: on the preview only; take `draft: true` out to publish it');
  console.log(`${slug}: No. ${numberOf(slug)}, ${paragraphs.length} paragraphs, ${words} words`);
  for (const n of notes) console.log(`  note: ${n}`);
  for (const p of problems) console.log(`  PROBLEM: ${p}`);
  if (problems.length) process.exit(1);
}

// ------------------------------------------------------------------------------------------------ linkedin
async function linkedin() {
  const [slug] = positional;
  if (!slug) die('linkedin <slug> [--out <folder>]');
  const { front, body } = readNote(slug);
  const n = numberOf(slug);
  const { paragraphs, links } = plain(body);
  const text = [front.title, ...paragraphs].join('\n\n');
  if (text.length > LINKEDIN_MAX) die(`${text.length} characters: LinkedIn takes ${LINKEDIN_MAX}`);
  const url = `${site.url}/writing/${slug}/`;
  const comment = [writing.linkedin.comment.replace('{url}', url), ...links].join('\n');
  const stem = `note-${n}-${slug}`;
  const out = opt('--out', path.join(os.homedir(), 'Downloads', stem));
  mkdirSync(out, { recursive: true });

  // the slides: Chrome draws the whole scroll, then it is cut a page at a time
  const note: SlideNote = {
    slug,
    number: n,
    title: front.title,
    published: String(front.published),
    from: front.from && {
      repo: front.from.repo,
      commits: (front.from.commits ?? []).map((c) => ({ ...c, date: String(c.date) })),
    },
    tally: front.tally,
    slides: front.slides,
    figure: front.figure,
    paragraphs,
  };
  const { html, count } = slidesHtml(note);
  const page = path.join(os.tmpdir(), `${stem}-slides.html`);
  writeFileSync(page, html);
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const tab = await browser.newPage({ viewport: { width: count * PAGE.w, height: PAGE.h }, deviceScaleFactor: 1 });
  await tab.goto(`file://${page}`);
  await tab.evaluate(() => document.fonts.ready);
  await tab.waitForTimeout(300);
  const strip = await tab.screenshot();
  const slides: string[] = [];
  const jpegs: string[] = [];
  for (let i = 0; i < count; i++) {
    const cut = sharp(strip).extract({ left: i * PAGE.w, top: 0, width: PAGE.w, height: PAGE.h });
    const f = path.join(out, `slide-${i + 1}.png`);
    await cut.clone().png().toFile(f);
    slides.push(f);
    jpegs.push((await cut.clone().jpeg({ quality: 90 }).toBuffer()).toString('base64'));
  }
  // the PDF a document post takes: one slide a page
  const pdfPage = await browser.newPage();
  await pdfPage.setContent(
    `<!doctype html><html><head><title>${front.title.replace(/</g, '&lt;')}</title><style>@page{size:${PAGE.w}px ${PAGE.h}px;margin:0}*{margin:0}img{display:block;width:${PAGE.w}px;height:${PAGE.h}px;break-after:page}</style></head><body>${jpegs.map((j) => `<img src="data:image/jpeg;base64,${j}">`).join('')}</body></html>`,
  );
  const pdf = path.join(out, `${stem}.pdf`);
  await pdfPage.pdf({ path: pdf, width: `${PAGE.w}px`, height: `${PAGE.h}px`, printBackground: true });
  await browser.close();
  writeFileSync(path.join(out, 'post.txt'), `${text}\n\n---- first comment ----\n${comment}\n`);
  try {
    execFileSync('pbcopy', { input: text });
    execFileSync('open', ['-R', pdf]);
  } catch {
    // not a Mac: the files are there all the same
  }
  const home = (p: string) => p.replace(os.homedir(), '~');
  console.log(`---- the post (copied to the clipboard; also ${home(path.join(out, 'post.txt'))}) ----\n`);
  console.log(text);
  console.log(`\n---- its slides: a document post (${count} pages of ${PAGE.w} x ${PAGE.h}) ----\n${home(pdf)}`);
  console.log(`(and each page as a picture: ${slides.map((f) => path.basename(f)).join(', ')})`);
  console.log(`\n---- the first comment, once it is posted ----\n${comment}`);
  if (front.draft) console.log('\n(still a draft: publish it on the site before the comment points to it)');
}

const COMMANDS: Record<string, () => unknown> = { commits, figure, check, linkedin };
const fn = COMMANDS[cmd ?? ''];
if (!fn) die(`one of: ${Object.keys(COMMANDS).join(', ')} (see the top of tools/post.ts)`);
await fn();
