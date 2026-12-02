import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { ComponentType } from 'react';
import { z } from 'zod';
import { writing } from '@content/pages/writing';
import { imageSize } from '@/lib/image-size';
import type { Entry } from './properties';

/**
 * The writing: one MDX file per note in content/writing/ (its file name is its address, /writing/<file-name>/).
 * A note is one file and nothing else: its number, its card for LinkedIn and its link preview, the feed, the
 * sitemap and Writing all follow from it. Front matter, checked here (a bad one fails the build):
 *   title, published, description                      what every note has
 *   kind?        what kind of note it is, one of content/pages/writing.ts `kinds` (an explainer, an experiment, a fix)
 *   topic?       what it is about, one of content/pages/writing.ts `topics`
 *   from?        the work it came from: { repo, commits? }, a repository of his on GitHub and the commits the note
 *                is sealed with, each { sha, date, subject, files, added, removed } as git has them (the sha in
 *                full: its first eight characters are carved in the seal; `node tools/post.ts commits` prints them)
 *   figure?      its own picture: { file, alt, caption? }, the file in public/writing/<slug>/
 *   tally?       a number made visible, drawn on the sheet itself: { label?, big, beside?, marks, alt }, one mark
 *                per thing counted (`marks`: up to four kinds, each { n, label }); the body places it with <Tally />
 *   slides?      LinkedIn's middle slides, when the note's own paragraphs are not the cut (each { label?, lead?,
 *                big?, beside?, tally?, figure?, text? }); the first slide (its title) and the last (its last line,
 *                signed and sealed) are always made from the note (tools/slides.ts)
 *   linkedin?    the address of the same note posted on LinkedIn (where it is discussed)
 *   featured?    true: Writing features it at the head of the page (the newest so marked; else the newest note)
 *   draft?       true: built only in a preview (NEXT_PUBLIC_INK_QA=1), never on the live site
 *   modified?, modifiedNote?, metaDescription? (else the description), keywords?
 * Found in the note itself, for Writing's list and its filter: its year, its reading time (and its band of
 * `lengths`), and what it carries besides its words (`includes`: its tally, its picture, a table, a quotation, code,
 * its commits). Newest first everywhere. How to add one: CONTENT.md, or /post in Claude Code (.claude/skills/post).
 */

const isoDate = z.union([z.string(), z.date()]).transform((v, ctx) => {
  const s = v instanceof Date ? v.toISOString().slice(0, 10) : v;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) ctx.addIssue({ code: 'custom', message: `not an ISO date (YYYY-MM-DD): ${s}` });
  return s;
});

export const noteFrontmatter = z
  .object({
    title: z.string().min(1).max(90),
    kind: z
      .string()
      .refine((k) => k in writing.kinds, `a kind of content/pages/writing.ts: ${Object.keys(writing.kinds).join(', ')}`)
      .optional(),
    published: isoDate,
    modified: isoDate.optional(),
    modifiedNote: z.string().optional(),
    /** the note in one line: under its title on Writing, on its card, in the feed and in search */
    description: z.string().min(1).max(200),
    metaDescription: z.string().min(1).max(160).optional(),
    keywords: z.array(z.string()).default([]),
    topic: z
      .string()
      .refine(
        (t) => t in writing.topics,
        `a topic of content/pages/writing.ts: ${Object.keys(writing.topics).join(', ')}`,
      )
      .optional(),
    from: z
      .object({
        repo: z.string().regex(/^[\w.-]+$/, 'a repository name, as on GitHub'),
        commits: z
          .array(
            z
              .object({
                sha: z.string().regex(/^[0-9a-f]{40}$/, "the commit's whole hash"),
                date: isoDate,
                subject: z.string().min(1).max(120),
                files: z.number().int().min(0),
                added: z.number().int().min(0),
                removed: z.number().int().min(0),
              })
              .strict(),
          )
          .max(4)
          .default([]),
      })
      .strict()
      .optional(),
    figure: z
      .object({
        file: z.string().regex(/^[\w.-]+\.(png|jpe?g|webp)$/, 'a .png, .jpg or .webp in public/writing/<slug>/'),
        alt: z.string().min(1),
        caption: z.string().optional(),
      })
      .strict()
      .optional(),
    tally: z
      .object({
        label: z.string().max(40).optional(),
        big: z.string().min(1).max(6),
        beside: z.string().max(60).optional(),
        marks: z
          .array(z.object({ n: z.number().int().min(0).max(200), label: z.string().min(1).max(24) }).strict())
          .min(1)
          .max(4),
        /** what it shows, in a sentence (read out in place of the marks) */
        alt: z.string().min(1),
      })
      .strict()
      .optional(),
    slides: z
      .array(
        z
          .object({
            label: z.string().max(40).optional(),
            lead: z.string().max(140).optional(),
            big: z.string().max(6).optional(),
            beside: z.string().max(60).optional(),
            tally: z.literal(true).optional(),
            figure: z.literal(true).optional(),
            text: z.string().max(280).optional(),
          })
          .strict()
          .refine((v) => v.lead || v.big || v.text || v.tally || v.figure, 'a slide with nothing on it'),
      )
      .min(1)
      .max(4)
      .optional(),
    linkedin: z
      .string()
      .regex(/^https:\/\/www\.linkedin\.com\/\S+$/, 'a https://www.linkedin.com/… address')
      .optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  })
  .strict();

export interface NoteFigure {
  src: string;
  /** the file on disk (the card reads it) */
  path: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
}

export type NoteCommit = NonNullable<z.infer<typeof noteFrontmatter>['from']>['commits'][number];
export type NoteTally = NonNullable<z.infer<typeof noteFrontmatter>['tally']>;
export type NoteSlide = NonNullable<z.infer<typeof noteFrontmatter>['slides']>[number];

export type NoteMeta = Omit<z.infer<typeof noteFrontmatter>, 'figure' | 'metaDescription'> & {
  slug: string;
  href: string;
  metaDescription: string;
  figure?: NoteFigure;
  /** its place in the series, the first note No. 1 (by date published) */
  number: number;
  /** words in its body */
  words: number;
  /** how long it takes to read, in minutes (at 220 words a minute, one at least) */
  minutes: number;
  /** its sections (its `##` headings) and their anchors, as rehype-slug gives them: its page's "On this page" */
  sections: { id: string; text: string }[];
  /** its closing line, plain (a short note ends on its point): Writing's featured plate, when it has no figure */
  closing: string;
  /** the year it was published */
  year: string;
  /** its band of reading time (content/pages/writing.ts `lengths`) */
  length: string;
  /** what it carries besides its words, keys of content/pages/writing.ts `includes` */
  includes: string[];
};
export interface Note {
  meta: NoteMeta;
  Body: ComponentType<{ components?: Record<string, unknown> }>;
}

const DIR = path.join(process.cwd(), 'content', 'writing');
/** Drafts are built in a preview only (the dev server and QA builds), never on the live site. */
export const SHOW_DRAFTS = process.env.NEXT_PUBLIC_INK_QA === '1';

/** Addresses under /writing/ that are Writing's own (its numbered pages, /writing/page/2/), so no note may take
 *  them as its name. */
const RESERVED = new Set(['page']);

function files(): string[] {
  const slugs = readdirSync(DIR)
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => f.slice(0, -4))
    .sort();
  for (const s of slugs)
    if (RESERVED.has(s))
      throw new Error(`content/writing/${s}.mdx: /writing/${s}/ is Writing's own; name it otherwise`);
  return slugs;
}

/** The body's words, front matter and markup aside. */
function countWords(src: string): number {
  const body = src.replace(/^---\n[\s\S]*?\n---\n/, '');
  return body
    .replace(/<[^>]+>/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/[#>*_`|[\]-]/g, ' ')
    .split(/\s+/)
    .filter((w) => /\w/.test(w)).length;
}

/** The band of reading time a note's minutes fall in. */
export const lengthOf = (minutes: number) =>
  (writing.lengths.find((l) => l.upTo === undefined || minutes <= l.upTo) ?? writing.lengths.at(-1)!).id;

/** What a note carries besides its words, in the order of content/pages/writing.ts `includes`. */
export function includesOf(src: string, data: { tally?: unknown; figure?: unknown; from?: { commits: unknown[] } }) {
  const body = src.replace(/^---\n[\s\S]*?\n---\n/, '');
  const has: Record<string, boolean> = {
    chart: Boolean(data.tally),
    picture: Boolean(data.figure),
    table: /^\|.*\|\s*$/m.test(body),
    quote: /<Quote\b|^>\s/m.test(body),
    code: /^```/m.test(body),
    commits: (data.from?.commits.length ?? 0) > 0,
  };
  return Object.keys(writing.includes).filter((k) => has[k]);
}

/** Markdown and MDX taken out of a line of the body. */
const plainLine = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^\w])_([^_]+)_(?=[^\w]|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** A heading's anchor, as rehype-slug (github-slugger) makes it: lower case, punctuation out, spaces to hyphens. */
function anchors() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/ /g, '-');
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}-${n}` : base;
  };
}

/** The body's sections and its closing paragraph. */
export function outline(src: string): { sections: NoteMeta['sections']; closing: string } {
  const body = src.replace(/^---\n[\s\S]*?\n---\n/, '');
  const slug = anchors();
  const sections = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => {
    const text = plainLine(m[1]!);
    return { id: slug(text), text };
  });
  const blocks = body
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b && !/^<\w+[^>]*\/>$/.test(b));
  const last = blocks.at(-1) ?? '';
  const prose = !/^(#|[-*] |\||<|>)/.test(last);
  return { sections, closing: prose ? plainLine(last) : '' };
}

async function read(slug: string) {
  const mod = (await import(`../../../content/writing/${slug}.mdx`)) as { default: Note['Body']; frontmatter: unknown };
  const parsed = noteFrontmatter.safeParse(mod.frontmatter);
  if (!parsed.success) throw new Error(`content/writing/${slug}.mdx: ${parsed.error.message}`);
  return { data: parsed.data, Body: mod.default };
}

/** Every note in the order they were published (the series' numbers follow it), drafts last. */
async function load(): Promise<Note[]> {
  const all = await Promise.all(files().map(async (slug) => ({ slug, ...(await read(slug)) })));
  const kept = all.filter((n) => SHOW_DRAFTS || !n.data.draft);
  kept.sort(
    (a, b) =>
      Number(a.data.draft) - Number(b.data.draft) ||
      a.data.published.localeCompare(b.data.published) ||
      a.slug.localeCompare(b.slug),
  );
  return kept.map(({ slug, data, Body }, i): Note => {
    const { figure, metaDescription, ...rest } = data;
    const src = readFileSync(path.join(DIR, `${slug}.mdx`), 'utf8');
    const count = countWords(src);
    const mins = Math.max(1, Math.round(count / 220));
    let fig: NoteFigure | undefined;
    if (figure) {
      const file = path.join(process.cwd(), 'public', 'writing', slug, figure.file);
      const size = imageSize(readFileSync(file));
      if (!size) throw new Error(`content/writing/${slug}.mdx: cannot read the size of ${file}`);
      fig = { src: `/writing/${slug}/${figure.file}`, path: file, ...size, alt: figure.alt, caption: figure.caption };
    }
    return {
      meta: {
        ...rest,
        slug,
        href: `/writing/${slug}/`,
        metaDescription: metaDescription ?? data.description,
        ...(fig ? { figure: fig } : {}),
        number: i + 1,
        words: count,
        minutes: mins,
        ...outline(src),
        year: data.published.slice(0, 4),
        length: lengthOf(mins),
        includes: includesOf(src, data),
      },
      Body,
    };
  });
}
// (read once per build; the dev server reads again on every request, so a note being written shows as it changes)
let cached: Promise<Note[]> | undefined;
const series = () => (process.env.NODE_ENV === 'production' ? (cached ??= load()) : load());

/** The notes this build carries (drafts only in a preview), by address. */
export async function noteSlugs(): Promise<string[]> {
  return (await series()).map((n) => n.meta.slug).sort();
}

export async function loadNote(slug: string): Promise<Note> {
  const note = (await series()).find((n) => n.meta.slug === slug);
  if (!note) throw new Error(`content/writing/${slug}.mdx: no such note in this build`);
  return note;
}

/** Every note's front matter, newest first. */
export async function allNotes(): Promise<NoteMeta[]> {
  return (await series()).map((n) => n.meta).reverse();
}

/** A note as Writing's list knows it (features/writing/properties). */
export const entryOf = (n: NoteMeta): Entry => ({
  slug: n.slug,
  title: n.title,
  line: n.description,
  date: n.published,
  minutes: n.minutes,
  order: n.number,
  ...(n.topic ? { topic: n.topic } : {}),
  ...(n.kind ? { kind: n.kind } : {}),
  ...(n.from ? { project: n.from.repo } : {}),
  includes: n.includes,
  length: n.length,
  year: n.year,
});

/**
 * The build's index of notes (/writing/notes.json): every note as the list knows it, newest first, and a short tag
 * of its contents. The list asks for it by the tag (/writing/notes.json?v=<tag>), so a browser that holds an index
 * holds the one this page was built with.
 */
export async function noteIndex(): Promise<{ notes: Entry[]; tag: string }> {
  const notes = (await allNotes()).map(entryOf);
  const tag = createHash('sha256').update(JSON.stringify(notes)).digest('hex').slice(0, 10);
  return { notes, tag };
}

/** The note Writing features: the newest marked `featured`, else the newest. */
export const featuredNote = (notes: NoteMeta[]): NoteMeta | undefined => notes.find((n) => n.featured) ?? notes[0];
