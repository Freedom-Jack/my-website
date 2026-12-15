import { onPaper } from './paper.ts';

import { findBreaches, type Finding } from '../../lib/compliance.ts';
import { imageSize } from '../../lib/image-size.ts';

/**
 * The showcase format, version 1 (docs/SHOWCASE.md): the one form in which a project describes itself to the
 * Projects page. A project carries a `.showcase/` folder in its own repository: `project.json` (every word the page
 * shows about it) and, if it has one, its picture (a drawing that draws itself in once, or a short silent film with a
 * still). Which projects the page shows, and in what order, is his own choice on GitHub: the repositories pinned on
 * his profile. The folder says how a project is shown, never whether.
 *
 * This file is the format's rules and nothing else. Pure, no Node and no network: the site runs it on what it reads
 * from GitHub, `tools/showcase.ts` runs it on a folder on disk, and the tests run it on the committed snapshot.
 * (Relative imports with their extensions, so Node runs it as it is for the tools.)
 */

export const SHOWCASE_VERSION = 1;
export const OWNER = 'Freedom-Jack';

/**
 * Never shown on Projects, and never linked from it or from a note, whatever a folder says. `career-kit` (once
 * `job-application`): his application materials, and its public history holds the old résumé's phone number (its one
 * link on the site is the résumé's PDF, on his word: AGENTS.md, hard rules). `my-website`: this site's own source,
 * until its history no longer holds the old résumé file (AGENTS.md, the launch gate; content/site.ts showSourceCode).
 */
const NEVER = new Set(['job-application', 'career-kit', 'my-website']);
export const never = (repo: string) => NEVER.has(repo.toLowerCase());
/** A repository's address on GitHub, or null for one that may never be linked. */
export const repoUrl = (repo: string): string | null => (never(repo) ? null : `https://github.com/${OWNER}/${repo}`);

export const STATES = ['idea', 'prototype', 'building', 'in-use', 'resting', 'finished'] as const;
export type State = (typeof STATES)[number];

export const LIMITS = {
  title: 40, // characters
  line: 160,
  alt: 200,
  caption: 160,
  svg: 150 * 1024, // bytes
  picture: 300 * 1024,
  film: 1536 * 1024,
  folder: 4 * 1024 * 1024,
  pictureWidth: 1200, // pixels, at least
} as const;

/** The house palette: ink on paper, a little azurite and indigo, jade for what is live. */
export const PALETTE = [
  '#0c151c',
  '#2b3941',
  '#4b5b64',
  '#8a9aa3',
  '#244a63',
  '#2e79b0',
  '#1c7d82',
  '#f4f2ec',
  '#f9faf8',
  '#eff1ee',
];

export interface Showcase {
  showcase: typeof SHOWCASE_VERSION;
  /** the project's name as the page shows it */
  title: string;
  /** what it is, in one line */
  line: string;
  state: State;
  /** the year it began; left out: the year its repository was created */
  since?: number;
  figure?: {
    /** the picture: a drawing (.svg), or a film's still */
    file: string;
    /** one or two films of it: a .webm, and an .mp4 beside it */
    film?: string[];
    /** what the picture shows, for someone who cannot see it */
    alt: string;
    /** what the picture means: the numbers in it */
    caption?: string;
  };
  links?: { try?: string; read?: string };
}

export interface Checked {
  ok: boolean;
  errors: string[];
  /** notes: outside the house look, but not wrong */
  warnings: string[];
  project: Showcase | null;
}

/** A file of the folder: its bytes, or only its size where the bytes were not read (a film, read from GitHub). */
export type FolderFile = Uint8Array | { size: number };
const sizeOf = (f: FolderFile) => (f instanceof Uint8Array ? f.byteLength : f.size);

const FILE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PUBLIC_EMAIL = 'qxjack@gmail.com';
const ADDRESS_IN_WORDS = /\bhttps?:\/\/|\bwww\./i;
const ext = (name: string) => name.slice(name.lastIndexOf('.') + 1);
const kb = (n: number) => `${Math.round(n / 1024)} KB`;

/** The site's hard rules (lib/compliance), as this format says them. */
const BREACH: Record<Finding['rule'], string> = {
  cjk: 'no Chinese, Japanese or Korean text (Chinese appears on the site only as drawings)',
  phone: 'looks like it holds a phone number',
  pmp: 'names a project-management credential',
  street: 'looks like it holds a street address',
  city: 'names the city where he lives (no location is on the site)',
  'old-pdf': 'names the old résumé file',
};

/** What is wrong with one piece of the words (empty: fine). The site's hard rules, on every word a project sends. */
export function wordErrors(label: string, value: unknown, max: number, { stop = true } = {}): string[] {
  if (typeof value !== 'string' || !value.trim()) return [`${label}: missing`];
  const out: string[] = [];
  const say = (msg: string) => out.push(`${label}: ${msg}`);
  if (value !== value.trim() || /[\n\r\t]/.test(value)) say('one line, no space at either end');
  if ([...value].length > max) say(`${[...value].length} characters, at most ${max}`);
  if (stop && !/[.!?]$/.test(value)) say('must end with a full stop');
  for (const b of findBreaches(value)) say(BREACH[b.rule]);
  if ((value.match(EMAIL) ?? []).some((e) => e.toLowerCase() !== PUBLIC_EMAIL))
    say('holds an email address other than the public one');
  if (ADDRESS_IN_WORDS.test(value)) say('no web address in the words (links go in "links")');
  return out;
}

const SVG_NEVER: Array<[RegExp, string]> = [
  [/<script[\s>/]/i, 'no <script>'],
  [/<foreignObject[\s>/]/i, 'no <foreignObject>'],
  [/<(?:iframe|object|embed|audio|video)[\s>/]/i, 'no embedded pages or media'],
  [/<image[\s>/]/i, 'no embedded pictures (<image>): a figure is drawn'],
  [/<a[\s>/]/i, 'no links in a picture'],
  [/\son[a-z]+\s*=/i, 'no event attributes'],
  [
    /<(?:text|tspan|textPath|title|desc)[\s>/]/i,
    'no words in a picture: the caption and the alt text live in project.json',
  ],
  [/(?:href|src)\s*=\s*["'](?!#)/i, 'no references outside the file'],
  [/url\(\s*["']?(?!#)/i, 'no url() other than to the file’s own parts'],
  [/@import/i, 'no @import'],
  [/<!ENTITY|<!DOCTYPE/i, 'no DOCTYPE or entities'],
  [
    /repeatCount\s*=\s*["']indefinite|animation[^;}]*\binfinite\b/i,
    'a figure moves once and rests: nothing that repeats for ever',
  ],
  [/<filter[\s>/]/i, 'no filters (they cost every frame on a phone)'],
];

/** A figure drawn as SVG: a picture and nothing else. */
export function svgErrors(name: string, text: string): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!/^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/.test(text)) return { errors: [`${name}: not an SVG file`], warnings };
  const vb = /<svg[^>]*\bviewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(text);
  if (!vb) errors.push(`${name}: the <svg> needs a viewBox`);
  else {
    const ratio = Number(vb[1]) / Number(vb[2]);
    if (!(ratio >= 1 && ratio <= 21 / 9 + 0.01))
      errors.push(`${name}: its shape is ${ratio.toFixed(2)}:1; between 1:1 and 21:9`);
    else if (Math.abs(ratio - 16 / 9) > 0.02)
      warnings.push(`${name}: its shape is ${ratio.toFixed(2)}:1; the house shape is 16:9`);
  }
  for (const [re, msg] of SVG_NEVER) if (re.test(text)) errors.push(`${name}: ${msg}`);
  const odd = [
    ...new Set((text.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? []).map((c) => c.toLowerCase())),
  ].filter((c) => !PALETTE.includes(c));
  if (odd.length) warnings.push(`${name}: colours outside the house palette: ${odd.slice(0, 6).join(' ')}`);
  return { errors, warnings };
}

/** A drawing's width and height, from its viewBox. */
export function svgSize(text: string): { width: number; height: number } | null {
  const vb = /<svg[^>]*\bviewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(text);
  return vb ? { width: Number(vb[1]), height: Number(vb[2]) } : null;
}

/** A drawing at rest: the same file with its motion switched off, so its last frame is what shows. */
export const stillOf = (svg: string) =>
  onPaper(svg).replace(/<\/svg>\s*$/, '<style>*{animation:none!important;transition:none!important}</style></svg>\n');
/** The still's file name beside a drawing's: figure.svg -> figure.still.svg. */
export const stillName = (file: string) => file.replace(/\.svg$/, '.still.svg');

const isWebm = (b: Uint8Array) => b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
const isMp4 = (b: Uint8Array) => b.length > 8 && String.fromCharCode(b[4]!, b[5]!, b[6]!, b[7]!) === 'ftyp';
/** Whether a film's bytes are the kind its name says. */
export const filmIs = (name: string, bytes: Uint8Array) => (name.endsWith('.webm') ? isWebm(bytes) : isMp4(bytes));

/**
 * Checks one `.showcase/` folder: `files` is every file in it by name. Returns what is wrong (errors: the project is
 * left out until they are fixed) and what is only outside the house look (warnings).
 */
export function checkFolder(files: ReadonlyMap<string, FolderFile>): Checked {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fail = (): Checked => ({ ok: false, errors, warnings, project: null });
  const raw = files.get('project.json');
  if (!(raw instanceof Uint8Array)) {
    errors.push('no project.json (a repository without one is simply not shown)');
    return fail();
  }
  let p: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(raw));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('must be one object');
    p = parsed as Record<string, unknown>;
  } catch (e) {
    errors.push(`project.json: not usable (${e instanceof Error ? e.message : String(e)})`);
    return fail();
  }

  const known = ['showcase', 'title', 'line', 'state', 'since', 'figure', 'links'];
  for (const k of Object.keys(p)) if (!known.includes(k)) errors.push(`project.json: unknown field "${k}"`);
  if (p.showcase !== SHOWCASE_VERSION)
    errors.push(`project.json: "showcase" must be ${SHOWCASE_VERSION} (the format's version)`);
  errors.push(...wordErrors('title', p.title, LIMITS.title, { stop: false }));
  errors.push(...wordErrors('line', p.line, LIMITS.line));
  if (!STATES.includes(p.state as State)) errors.push(`state: one of ${STATES.join(', ')}`);
  const year = (v: unknown) => Number.isInteger(v) && (v as number) >= 2000 && (v as number) <= 2100;
  if (p.since !== undefined && !year(p.since)) errors.push('since: a year');

  const used = new Set(['project.json']);
  const file = (label: string, name: unknown, exts: string[]): { name: string; data: FolderFile } | null => {
    if (typeof name !== 'string' || !FILE.test(name) || !exts.includes(ext(name))) {
      errors.push(`${label}: a file name in this folder ending in .${exts.join(', .')} (lower case, no folders)`);
      return null;
    }
    const data = files.get(name);
    if (!data) {
      errors.push(`${label}: ${name} is not in the folder`);
      return null;
    }
    used.add(name);
    return { name, data };
  };

  if (p.figure !== undefined) {
    const g = p.figure as Record<string, unknown>;
    if (!g || typeof g !== 'object' || Array.isArray(g)) errors.push('figure: must be an object');
    else {
      for (const k of Object.keys(g))
        if (!['file', 'film', 'alt', 'caption'].includes(k)) errors.push(`figure: unknown field "${k}"`);
      errors.push(...wordErrors('figure.alt', g.alt, LIMITS.alt));
      if (g.caption !== undefined) errors.push(...wordErrors('figure.caption', g.caption, LIMITS.caption));
      const pic = file('figure.file', g.file, ['svg', 'webp', 'png', 'jpg', 'jpeg']);
      const drawn = pic?.name.endsWith('.svg') ?? false;
      if (pic && drawn) {
        if (sizeOf(pic.data) > LIMITS.svg)
          errors.push(`${pic.name}: ${kb(sizeOf(pic.data))}, at most ${kb(LIMITS.svg)}`);
        if (pic.data instanceof Uint8Array) {
          const r = svgErrors(pic.name, new TextDecoder().decode(pic.data));
          errors.push(...r.errors);
          warnings.push(...r.warnings);
        }
      } else if (pic) {
        if (sizeOf(pic.data) > LIMITS.picture)
          errors.push(`${pic.name}: ${kb(sizeOf(pic.data))}, at most ${kb(LIMITS.picture)}`);
        if (pic.data instanceof Uint8Array) {
          const px = imageSize(pic.data);
          if (!px) errors.push(`${pic.name}: not a PNG, JPEG or WebP picture`);
          else {
            if (px.width < LIMITS.pictureWidth)
              errors.push(`${pic.name}: ${px.width} px wide, at least ${LIMITS.pictureWidth}`);
            const ratio = px.width / px.height;
            if (!(ratio >= 1 && ratio <= 21 / 9 + 0.05))
              errors.push(`${pic.name}: its shape is ${ratio.toFixed(2)}:1; between 1:1 and 21:9`);
          }
        }
      }
      if (g.film !== undefined) {
        const films = g.film;
        if (!Array.isArray(films) || films.length < 1 || films.length > 2)
          errors.push('figure.film: one or two files (a .webm, and an .mp4 beside it for browsers without WebM)');
        else {
          if (drawn)
            errors.push('figure.film: a film needs a still picture (PNG, JPEG or WebP) as its "file", not an SVG');
          for (const name of films) {
            const film = file('figure.film', name, ['webm', 'mp4']);
            if (!film) continue;
            if (sizeOf(film.data) > LIMITS.film)
              errors.push(`${film.name}: ${kb(sizeOf(film.data))}, at most ${kb(LIMITS.film)}`);
            if (film.data instanceof Uint8Array && !filmIs(film.name, film.data))
              errors.push(`${film.name}: not a ${ext(film.name)} file`);
          }
          if (!films.some((n) => typeof n === 'string' && n.endsWith('.webm')))
            warnings.push('figure.film: no .webm (it is the smaller one where it plays)');
        }
      }
    }
  }

  if (p.links !== undefined) {
    const l = p.links as Record<string, unknown>;
    if (!l || typeof l !== 'object' || Array.isArray(l)) errors.push('links: must be an object');
    else
      for (const [k, v] of Object.entries(l)) {
        if (!['try', 'read'].includes(k)) {
          errors.push(`links: unknown link "${k}" (try, read)`);
          continue;
        }
        let u: URL | null = null;
        try {
          u = new URL(String(v));
        } catch {
          /* not an address */
        }
        if (!u || u.protocol !== 'https:' || !u.hostname.includes('.') || u.username || u.password)
          errors.push(`links.${k}: an https address`);
      }
  }

  let total = 0;
  for (const [name, data] of files) {
    total += sizeOf(data);
    if (name.includes('/')) errors.push(`${name}: no folders inside .showcase`);
    else if (!used.has(name) && name !== 'README.md') warnings.push(`${name}: in the folder, used by nothing`);
  }
  if (total > LIMITS.folder)
    errors.push(`.showcase: ${(total / 1048576).toFixed(1)} MB in all, at most ${LIMITS.folder / 1048576} MB`);

  return { ok: errors.length === 0, errors, warnings, project: errors.length ? null : (p as unknown as Showcase) };
}

/** What GitHub itself knows about a repository: never taken from the folder. */
export interface RepoFacts {
  repo: string;
  url: string;
  /** ISO days */
  created: string;
  pushed: string;
  language: string | null;
  licence: string | null;
  /** its latest tag */
  tag: string | null;
}

/** A description that only holds a place: never shown as a project's line. */
const PLACEHOLDER = /^(tba|to be (announced|anounced)|coming soon|todo|wip)\.?$/i;

/**
 * A pinned repository with no showcase is still shown, plainly: its name, and its GitHub description as its line
 * where that is a sentence the site may show (a full stop is added). A placeholder, or a description that breaks
 * the rules every word is held to, is left out: the project then stands with its name alone.
 */
export function plainLine(description: string | null | undefined): string | null {
  const d = (description ?? '').trim();
  if (!d || PLACEHOLDER.test(d)) return null;
  const line = /[.!?]$/.test(d) ? d : `${d}.`;
  return wordErrors('line', line, LIMITS.line).length ? null : line;
}
