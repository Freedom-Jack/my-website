import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import snapshot from '@content/projects/snapshot.json';
import { factsOf } from '@/features/projects/github';
import {
  checkFolder,
  type FolderFile,
  LIMITS,
  never,
  plainLine,
  repoUrl,
  type RepoFacts,
  type Showcase,
  stillName,
  stillOf,
  svgErrors,
} from '@/features/projects/showcase';

/**
 * The showcase format (docs/SHOWCASE.md, features/projects/showcase): what a project's `.showcase/` folder may hold,
 * and the site's committed copy of the folders it shows.
 */
const bytes = (s: string) => new TextEncoder().encode(s);
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><rect width="960" height="540" fill="#f4f2ec"/><path d="M10 10h40" stroke="#0c151c"/></svg>`;
const base = { showcase: 1, title: 'Thing', line: 'A thing that does one thing.', state: 'building' };
const folder = (project: unknown, files: Record<string, FolderFile> = {}) =>
  checkFolder(
    new Map<string, FolderFile>([['project.json', bytes(JSON.stringify(project))], ...Object.entries(files)]),
  );
const drawn = { file: 'figure.svg', alt: 'A line on paper.' };

describe('a showcase folder (features/projects/showcase)', () => {
  it('passes with the four words alone: a row in the list', () => {
    const r = folder(base);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.project?.title).toBe('Thing');
  });

  it('is nothing without project.json, and says what is wrong with one that is not usable', () => {
    expect(checkFolder(new Map()).errors[0]).toContain('no project.json');
    expect(checkFolder(new Map([['project.json', bytes('{')]])).errors[0]).toContain('not usable');
    expect(folder([]).ok).toBe(false);
  });

  it('refuses an unknown field, another version, a state it does not know', () => {
    expect(folder({ ...base, stars: 9 }).errors.join()).toContain('unknown field "stars"');
    expect(folder({ ...base, showcase: 2 }).errors.join()).toContain('"showcase" must be 1');
    expect(folder({ ...base, state: 'done' }).errors.join()).toContain('state: one of');
    expect(folder({ ...base, since: 26 }).errors.join()).toContain('since: a year');
    // (his pins on GitHub say which projects are shown and in what order: the folder has no say in it)
    expect(folder({ ...base, pin: 1 }).errors.join()).toContain('unknown field "pin"');
  });

  it('holds every word to the site’s hard rules', () => {
    const errs = (line: string) => folder({ ...base, line }).errors.join(' | ');
    expect(errs('No full stop')).toContain('must end with a full stop');
    expect(errs(`${'long '.repeat(40)}.`)).toContain('at most 160');
    expect(errs(`Written ${String.fromCodePoint(0x5f90)} here.`)).toContain('no Chinese');
    expect(errs(`Call ${['416', '555', '0100'].join('-')} now.`)).toContain('phone number');
    expect(errs(`At ${[12, 'Example', 'Street'].join(' ')} today.`)).toContain('street address');
    expect(errs(`Write to someone${'@'}example.com today.`)).toContain('email address');
    expect(errs('Write to qxjack@gmail.com today.')).toBe('');
    expect(errs('See https://example.com for more.')).toContain('no web address');
    expect(folder({ ...base, title: 'A title that is far too long to be a project’s name' }).ok).toBe(false);
  });

  it('takes a drawing that is a picture and nothing else', () => {
    const r = folder({ ...base, figure: { ...drawn, caption: 'One line.' } }, { 'figure.svg': bytes(SVG) });
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(folder({ ...base, figure: drawn }).errors.join()).toContain('figure.svg is not in the folder');
    expect(folder({ ...base, figure: { file: 'figure.svg' } }, { 'figure.svg': bytes(SVG) }).errors.join()).toContain(
      'figure.alt: missing',
    );
    expect(folder({ ...base, figure: { ...drawn, file: '../figure.svg' } }).ok).toBe(false);
  });

  it('refuses a drawing that could do anything but be looked at', () => {
    const bad = (inner: string) => svgErrors('figure.svg', SVG.replace('</svg>', `${inner}</svg>`)).errors.join(' | ');
    expect(bad('<script>alert(1)</script>')).toContain('no <script>');
    expect(bad('<text x="1" y="1">words</text>')).toContain('no words in a picture');
    expect(bad('<image href="https://example.com/a.png"/>')).toContain('no embedded pictures');
    expect(bad('<use href="https://example.com/a.svg#x"/>')).toContain('no references outside the file');
    expect(bad('<rect onclick="x()"/>')).toContain('no event attributes');
    expect(bad('<style>.a{animation:a 1s infinite}</style>')).toContain('moves once and rests');
    expect(bad('<filter id="f"/>')).toContain('no filters');
    expect(bad('<foreignObject/>')).toContain('no <foreignObject>');
    expect(svgErrors('figure.svg', '<p>not one</p>').errors[0]).toContain('not an SVG');
    expect(svgErrors('figure.svg', SVG.replace(' viewBox="0 0 960 540"', '')).errors.join()).toContain('viewBox');
    // a reference to the file's own parts is fine; another colour or shape is a note, not an error
    expect(bad('<circle fill="url(#w1)"/>')).toBe('');
    expect(svgErrors('figure.svg', SVG.replace('#0c151c', '#ff0000')).warnings.join()).toContain('#ff0000');
    expect(svgErrors('figure.svg', SVG.replace('960 540', '960 720')).warnings.join()).toContain('house shape');
  });

  it('lifts only the kit’s removable paper and retains an unrelated rectangle', () => {
    expect(stillOf(SVG)).not.toContain('#f4f2ec');
    expect(stillOf(SVG)).toContain('M10 10h40');
    expect(stillOf(SVG.replace('#f4f2ec', '#2e79b0'))).toContain('#2e79b0');
  });

  it('takes a film only with a still, and holds each file to its size and kind', () => {
    const figure = { file: 'still.jpg', film: ['loop.webm'], alt: 'It runs.' };
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0]);
    expect(folder({ ...base, figure }, { 'still.jpg': { size: 40_000 }, 'loop.webm': webm }).errors).toEqual([]);
    expect(
      folder({ ...base, figure }, { 'still.jpg': { size: 40_000 }, 'loop.webm': bytes('not a film') }).errors.join(),
    ).toContain('not a webm file');
    expect(
      folder(
        { ...base, figure },
        { 'still.jpg': { size: 40_000 }, 'loop.webm': { size: LIMITS.film + 1 } },
      ).errors.join(),
    ).toContain('at most');
    expect(
      folder(
        { ...base, figure: { ...figure, file: 'figure.svg' } },
        { 'figure.svg': bytes(SVG), 'loop.webm': webm },
      ).errors.join(),
    ).toContain('a film needs a still picture');
    expect(
      folder({ ...base, figure }, { 'still.jpg': bytes('not a picture'), 'loop.webm': webm }).errors.join(),
    ).toContain('not a PNG, JPEG or WebP');
  });

  it('takes https links only, and notes a file nothing uses', () => {
    expect(folder({ ...base, links: { try: 'https://example.com/demo' } }).ok).toBe(true);
    expect(folder({ ...base, links: { try: 'http://example.com' } }).errors.join()).toContain('an https address');
    expect(folder({ ...base, links: { stars: 'https://example.com' } }).errors.join()).toContain('unknown link');
    expect(folder(base, { 'notes.txt': bytes('x') }).warnings.join()).toContain('used by nothing');
    expect(folder(base, { 'more/': { size: 0 } }).errors.join()).toContain('no folders inside');
  });

  it('never shows or links the application materials or this site’s own source', () => {
    for (const repo of ['job-application', 'career-kit', 'Career-Kit', 'my-website']) {
      expect(never(repo)).toBe(true);
      expect(repoUrl(repo)).toBeNull();
    }
    expect(repoUrl('briefbench')).toBe('https://github.com/Freedom-Jack/briefbench');
  });
});

describe('what GitHub itself says about a project', () => {
  it('shows a pinned repository with no showcase plainly: its description, where that may be shown', () => {
    expect(plainLine('A Java project which contains some cool cryptographic codes')).toBe(
      'A Java project which contains some cool cryptographic codes.',
    );
    expect(plainLine('Already a sentence.')).toBe('Already a sentence.');
    for (const none of [null, undefined, '', '  ', 'To be anounced', 'TBA', 'coming soon.', 'WIP'])
      expect(plainLine(none)).toBeNull();
    expect(plainLine(`Call ${['416', '555', '0100'].join('-')}`)).toBeNull();
    expect(plainLine('x'.repeat(200))).toBeNull();
  });
  it('reads GitHub’s facts as the page shows them', () => {
    expect(
      factsOf({
        name: 'x',
        url: 'https://github.com/Freedom-Jack/x',
        createdAt: '2026-10-28T12:00:00Z',
        pushedAt: '2026-11-30T08:00:00Z',
        primaryLanguage: { name: 'Python' },
        licenseInfo: { spdxId: 'NOASSERTION' },
        refs: { nodes: [{ name: 'v0.1.0' }] },
      }),
    ).toEqual({
      repo: 'x',
      url: 'https://github.com/Freedom-Jack/x',
      created: '2026-10-28',
      pushed: '2026-11-30',
      language: 'Python',
      licence: null,
      tag: 'v0.1.0',
    });
  });
});

describe('the committed copy (content/projects/snapshot.json, public/showcase)', () => {
  const projects = snapshot.projects as Array<{ facts: RepoFacts; showcase: Showcase | null; at: string }>;
  it('holds at least one project, and none that may never be shown', () => {
    expect(projects.length).toBeGreaterThan(0);
    expect(projects.filter((p) => never(p.facts.repo))).toEqual([]);
    expect(snapshot.read).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  for (const p of projects) {
    it(`${p.facts.repo}: its folder passes the format's own check, pictures and all`, () => {
      expect(p.facts.url).toBe(`https://github.com/Freedom-Jack/${p.facts.repo}`);
      if (!p.showcase) return; // (pinned, with no showcase: shown plainly, nothing of its own to check)
      const g = p.showcase.figure;
      const dir = path.join(process.cwd(), 'public/showcase', p.facts.repo, p.at);
      const files = new Map<string, FolderFile>([['project.json', bytes(JSON.stringify(p.showcase))]]);
      for (const name of g ? [g.file, ...(g.film ?? [])] : []) {
        expect(existsSync(path.join(dir, name)), `${name} is in public/showcase`).toBe(true);
        files.set(name, new Uint8Array(readFileSync(path.join(dir, name))));
      }
      const r = checkFolder(files);
      expect(r.errors).toEqual([]);
      // a drawing is also there at rest, and that file is the drawing with its motion off, nothing else
      if (g?.file.endsWith('.svg')) {
        const moving = readFileSync(path.join(dir, g.file), 'utf8');
        expect(readFileSync(path.join(dir, stillName(g.file)), 'utf8')).toBe(stillOf(moving));
      }
    });
  }
});
