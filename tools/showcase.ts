/**
 * The showcase format's tool (docs/SHOWCASE.md). A project shows itself on the Projects page through a `.showcase/`
 * folder in its own repository; the rules are src/features/projects/showcase.ts, and this runs them.
 *
 *   node tools/showcase.ts check <folder> [...]     checks a repository's folder (or its .showcase folder) on disk:
 *                                                   what a project runs before it pushes
 *   node tools/showcase.ts snapshot                 writes the site's committed copy from GitHub, as the site reads
 *                                                   it: the repositories pinned on his profile, in his order
 *   node tools/showcase.ts snapshot --from <dir> [--only a,b,c]
 *                                                   writes it from folders on disk (<dir>/<repo>/.showcase/), in the
 *                                                   order given: for showcases not on GitHub yet
 *
 * The committed copy is content/projects/snapshot.json and the pictures under public/showcase/<repo>/<hash>/. The
 * site serves it wherever it does not read GitHub (QA builds, the tests, a build with no token, GitHub down), so the
 * page always builds and the checks always see the same page. A folder that fails its check is left out of the copy
 * and the command fails. GitHub's facts come through the `gh` command line (signed in), or GITHUB_TOKEN.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import prettier from 'prettier';
import { imageSize } from '../src/lib/image-size.ts';
import { blob, factsOf, readFromGitHub, type Get } from '../src/features/projects/github.ts';
import {
  checkFolder,
  type FolderFile,
  never,
  OWNER,
  type RepoFacts,
  type Showcase,
  stillName,
  stillOf,
  svgSize,
} from '../src/features/projects/showcase.ts';
import { opt, rel, sha } from './lib.ts';

const [command, ...rest] = process.argv.slice(2);
const SNAPSHOT = path.join(process.cwd(), 'content/projects/snapshot.json');
const PICTURES = path.join(process.cwd(), 'public/showcase');

/** A `.showcase` folder on disk, as the checker reads it. */
function folder(where: string): { dir: string; files: Map<string, Uint8Array> } {
  let dir = path.resolve(where);
  if (path.basename(dir) !== '.showcase') dir = path.join(dir, '.showcase');
  const files = new Map<string, Uint8Array>();
  if (existsSync(dir))
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) files.set(`${name}/`, new Uint8Array());
      else files.set(name, new Uint8Array(readFileSync(p)));
    }
  return { dir, files };
}

function report(repo: string, r: { ok: boolean; errors: string[]; warnings: string[]; project: Showcase | null }) {
  const kind = r.project?.figure ? (r.project.figure.film ? 'a film' : 'a drawing') : 'no picture: a row in the list';
  console.log(r.ok ? `ok    ${repo}  (${kind})` : `FAIL  ${repo}`);
  for (const e of r.errors) console.log(`        error: ${e}`);
  for (const w of r.warnings) console.log(`        note:  ${w}`);
}

function check(targets: string[]): number {
  if (!targets.length) throw new Error('usage: node tools/showcase.ts check <repository or .showcase folder> [...]');
  let bad = 0;
  for (const t of targets) {
    const { dir, files } = folder(t);
    const r = checkFolder(files);
    report(path.basename(path.dirname(dir)), r);
    if (!r.ok) bad++;
  }
  return bad;
}

const token = () => process.env.GITHUB_TOKEN || execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
const get: Get = (url, init) => fetch(url, init);

/** What GitHub knows about every public repository of his, and which he has pinned on his profile, in his order. */
function fromGh(): { facts: Map<string, RepoFacts>; pinned: string[] } {
  const query = `query { user(login: "${OWNER}") { pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { name } } } repositories(first: 100, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER) { nodes { name url isArchived createdAt pushedAt primaryLanguage { name } licenseInfo { spdxId } refs(refPrefix: "refs/tags/", last: 1) { nodes { name } } } } } }`;
  const out = execFileSync('gh', ['api', 'graphql', '-f', `query=${query}`], { encoding: 'utf8' });
  const user = (
    JSON.parse(out) as {
      data: {
        user: {
          pinnedItems: { nodes: Array<{ name?: string }> };
          repositories: { nodes: Array<Parameters<typeof factsOf>[0] & { isArchived: boolean }> };
        };
      };
    }
  ).data.user;
  return {
    facts: new Map(user.repositories.nodes.filter((n) => !n.isArchived).map((n) => [n.name, factsOf(n)])),
    pinned: user.pinnedItems.nodes.map((n) => n.name ?? '').filter(Boolean),
  };
}

interface Entry {
  facts: RepoFacts;
  /** what its folder says; null for a pinned repository with no showcase (shown plainly) */
  showcase: Showcase | null;
  /** a plain project's line: its GitHub description, where the site may show it */
  plain: string | null;
  /** the folder's hash: the pictures' address, so a changed picture is a new address */
  at: string;
  picture: { width: number; height: number } | null;
}

async function snapshot(): Promise<number> {
  const from = opt('--from', '');
  const today = new Date().toISOString().slice(0, 10);
  const taken: Array<{ entry: Entry; files: Map<string, Uint8Array> }> = [];
  let bad = 0;
  let note: string;

  if (from) {
    // showcases that are not in their repositories yet: the folders on disk, in the order given (--only a,b,c),
    // which stands in for the order he pins them in
    const { facts, pinned } = fromGh();
    const all = readdirSync(from).filter((r) => existsSync(path.join(from, r, '.showcase/project.json')));
    const only = opt('--only', '');
    const repos = only ? only.split(',').map((r) => r.trim()) : all.sort();
    for (const repo of repos) {
      if (!all.includes(repo)) {
        console.log(`FAIL  ${repo}\n        error: no ${repo}/.showcase/project.json in ${from}`);
        bad++;
        continue;
      }
      if (never(repo)) {
        console.log(`never ${repo}  (it is never shown: src/features/projects/showcase.ts)`);
        continue;
      }
      const { files } = folder(path.join(from, repo));
      const r = checkFolder(files);
      report(repo, r);
      const f = facts.get(repo);
      if (!f) console.log(`        error: ${repo} is not a public repository of ${OWNER}`);
      if (!r.ok || !r.project || !f) {
        bad++;
        continue;
      }
      if (!pinned.includes(repo))
        console.log(
          `        note:  not pinned on his GitHub profile: the page read from GitHub will not show it until it is`,
        );
      taken.push({ entry: { facts: f, showcase: r.project, plain: null, at: '', picture: null }, files });
    }
    note = `The site’s committed copy of the projects it shows. Made from folders on disk, in the order given: these showcases are not in their repositories yet (tools/showcase.ts snapshot --from). Pinned on his GitHub profile that day: ${pinned.join(', ') || 'none'}.`;
  } else {
    // as the site reads it: the repositories pinned on his profile, in his order
    const key = token();
    const read = await readFromGitHub(key, get);
    for (const l of read.left) {
      report(l.repo, { ok: false, errors: l.errors, warnings: [], project: null });
      bad++;
    }
    for (const p of read.projects) {
      const files = new Map<string, Uint8Array>();
      if (!p.showcase) {
        console.log(
          `plain ${p.facts.repo}  (pinned, no .showcase folder: ${p.plain ? 'its description as its line' : 'its name alone'})`,
        );
        taken.push({ entry: { facts: p.facts, showcase: null, plain: p.plain, at: '', picture: null }, files });
        continue;
      }
      files.set('project.json', new TextEncoder().encode(`${JSON.stringify(p.showcase, null, 2)}\n`));
      for (const name of [p.showcase.figure?.file, ...(p.showcase.figure?.film ?? [])])
        if (name && p.files[name]) files.set(name, await blob(p.facts.repo, p.files[name].id, key, get));
      const r = checkFolder(files as Map<string, FolderFile>);
      report(p.facts.repo, r);
      if (!r.ok || !r.project) {
        bad++;
        continue;
      }
      taken.push({ entry: { facts: p.facts, showcase: r.project, plain: null, at: '', picture: null }, files });
    }
    note =
      'The site’s committed copy of the projects it shows: the repositories pinned on his GitHub profile, in his order, as read from GitHub (tools/showcase.ts snapshot).';
  }

  // the pictures, under an address that is their own hash; a drawing also at rest
  rmSync(PICTURES, { recursive: true, force: true });
  for (const { entry, files } of taken) {
    const g = entry.showcase?.figure;
    if (!g) continue;
    const names = [g.file, ...(g.film ?? [])];
    entry.at = sha(names.map((n) => `${n}:${sha(files.get(n)!)}`).join('\n')).slice(0, 12);
    const dir = path.join(PICTURES, entry.facts.repo, entry.at);
    mkdirSync(dir, { recursive: true });
    for (const n of names) writeFileSync(path.join(dir, n), files.get(n)!);
    const pic = files.get(g.file)!;
    if (g.file.endsWith('.svg')) {
      const text = new TextDecoder().decode(pic);
      writeFileSync(path.join(dir, stillName(g.file)), stillOf(text));
      entry.picture = svgSize(text);
    } else entry.picture = imageSize(pic);
  }

  // (kept in the order they are shown in)
  const data = { read: today, note, projects: taken.map((t) => t.entry) };
  mkdirSync(path.dirname(SNAPSHOT), { recursive: true });
  const text = await prettier.format(JSON.stringify(data), {
    ...(await prettier.resolveConfig(SNAPSHOT)),
    filepath: SNAPSHOT,
  });
  writeFileSync(SNAPSHOT, text);
  console.log(`${rel(SNAPSHOT)}: ${data.projects.length} projects, read ${today}; pictures under ${rel(PICTURES)}/`);
  return bad;
}

try {
  const bad = command === 'check' ? check(rest) : command === 'snapshot' ? await snapshot() : -1;
  if (bad < 0)
    throw new Error('usage: node tools/showcase.ts check <folder> [...] | snapshot [--from <dir> [--only a,b,c]]');
  process.exit(bad ? 1 : 0);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(2);
}
