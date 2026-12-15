import 'server-only';
import snapshot from '@content/projects/snapshot.json';
import { selection } from '@content/projects/selection';
import { site } from '@content/site';
import { matchesEdition } from './edition';
import { type Get, readFromGitHub } from './github';
import { never, type RepoFacts, type Showcase, type State, stillName } from './showcase';

/**
 * The open projects, as the Projects page shows them (docs/SHOWCASE.md): the repositories pinned on his GitHub
 * profile, in his order, each told by its own `.showcase/` folder (one with no folder is shown plainly). Read on the
 * server only: the visitor's browser never calls GitHub (the colophon's promise, and the page stays plain HTML).
 *
 * Where it may (content/site.ts `showcaseLive`, a GITHUB_TOKEN, not a QA build) the page reads each repository's
 * `.showcase/` folder from GitHub, at most once an hour, and serves the pictures from this site's own address
 * (app/showcase). Everywhere else, and whenever GitHub cannot be reached, it reads the committed copy
 * (content/projects/snapshot.json, public/showcase/): the page always builds, and the checks see the same page.
 */

export interface Figure {
  /** a drawing draws itself in once; a film plays; a picture is still */
  kind: 'drawing' | 'film' | 'picture';
  alt: string;
  caption: string | null;
  /** what stands on the sheet at rest */
  still: string;
  /** a drawing's own file, with its motion */
  moving: string | null;
  films: Array<{ src: string; type: string }>;
  width: number;
  height: number;
}
export interface Project {
  repo: string;
  url: string;
  title: string;
  /** what it is, in one line; empty for a plain project whose description may not be shown */
  line: string;
  /** where it stands; null for a plain project (no showcase says) */
  state: State | null;
  since: number;
  /** ISO day of the last commit */
  pushed: string;
  language: string | null;
  licence: string | null;
  tag: string | null;
  links: { try: string | null; read: string | null };
  figure: Figure | null;
}
export interface Open {
  /** the day the list was read (ISO) */
  read: string;
  /** whether it was read from GitHub just now, or from the committed copy */
  live: boolean;
  /** in the order he pinned them */
  projects: Project[];
}

/** These labels and the paired layout belong to one set of drawings.
 * A different file, crop, order or live feed gets the regular project rows. */
export function selectionNotes({ live, read, projects }: Open) {
  if (live || read !== selection.date) return;
  const entries = Object.entries(selection.projects);
  if (projects.length !== entries.length) return;
  for (const [index, item] of projects.entries()) {
    const [repo, { at }] = entries[index];
    const art = item.figure;
    const base = `/showcase/${repo}/${at}/`;
    if (
      item.repo !== repo ||
      art?.kind !== 'drawing' ||
      art.width !== 960 ||
      art.height !== 540 ||
      art.still !== base + 'figure.still.svg?paper=1' ||
      art.moving !== base + 'figure.svg'
    )
      return;
  }
  return entries.map(([, entry]) => entry.notes);
}

const REVALIDATE = 3600;
const TYPES: Record<string, string> = { webm: 'video/webm', mp4: 'video/mp4' };

function project(
  facts: RepoFacts,
  s: Showcase | null,
  plain: string | null,
  picture: { width: number; height: number } | null,
  at: (file: string) => string,
): Project {
  const g = s?.figure;
  const drawn = g?.file.endsWith('.svg') ?? false;
  return {
    repo: facts.repo,
    url: facts.url,
    title: s?.title ?? facts.repo,
    line: s?.line ?? plain ?? '',
    state: s?.state ?? null,
    since: s?.since ?? Number(facts.created.slice(0, 4)),
    pushed: facts.pushed,
    language: facts.language,
    licence: facts.licence,
    tag: facts.tag,
    links: { try: s?.links?.try ?? null, read: s?.links?.read ?? null },
    figure: g
      ? {
          kind: g.film ? 'film' : drawn ? 'drawing' : 'picture',
          alt: g.alt,
          caption: g.caption ?? null,
          still: drawn ? `${at(stillName(g.file))}?paper=1` : at(g.file),
          moving: drawn ? at(g.file) : null,
          films: (g.film ?? []).map((f) => ({ src: at(f), type: TYPES[f.slice(f.lastIndexOf('.') + 1)] ?? '' })),
          width: picture?.width ?? 960,
          height: picture?.height ?? 540,
        }
      : null,
  };
}

interface Kept {
  facts: RepoFacts;
  showcase: Showcase | null;
  plain?: string | null;
  at: string;
  picture: { width: number; height: number } | null;
}

function fromSnapshot(): Open {
  const projects = (snapshot.projects as Kept[])
    .filter((p) => !never(p.facts.repo))
    .map((p) =>
      project(p.facts, p.showcase, p.plain ?? null, p.picture, (file) => `/showcase/${p.facts.repo}/${p.at}/${file}`),
    );
  if (matchesEdition(snapshot)) {
    const order = Object.keys(selection.projects);
    const rank = (repo: string) => (order.includes(repo) ? order.indexOf(repo) : order.length);
    projects.sort((a, b) => rank(a.repo) - rank(b.repo));
    for (const p of projects) {
      const entry = selection.projects[p.repo];
      if (!entry) continue;
      p.line = entry.line;
      if (p.figure) p.figure.caption = entry.caption;
    }
  }
  return { read: snapshot.read, live: false, projects };
}

/** The site's own fetch: GitHub's answer is kept for an hour; a file named by its own id is kept for good. */
const get: Get = (url, init, kept) =>
  fetch(url, {
    ...init,
    cache: 'force-cache',
    next: { revalidate: kept ? false : REVALIDATE, tags: ['projects'] },
  });

export async function openProjects(): Promise<Open> {
  const token = process.env.GITHUB_TOKEN;
  if (!site.showcaseLive || !token || process.env.NEXT_PUBLIC_INK_QA === '1') return fromSnapshot();
  try {
    const read = await readFromGitHub(token, get);
    for (const l of read.left) console.warn(`Projects: ${l.repo} is left out: ${l.errors.join('; ')}`);
    const projects = read.projects.map((p) =>
      // (a file's address carries its own id in the repository: what the file is, not what it is called)
      project(p.facts, p.showcase, p.plain, p.picture, (file) => {
        const own = p.files[file] ?? p.files[file.replace(/\.still\.svg$/, '.svg')];
        return `/showcase/${p.facts.repo}/${own?.id ?? 'none'}/${file}`;
      }),
    );
    return { read: new Date().toISOString().slice(0, 10), live: true, projects };
  } catch (err) {
    console.warn(`Projects: GitHub unavailable (${String(err)}); using the copy of ${snapshot.read}`);
    return fromSnapshot();
  }
}
