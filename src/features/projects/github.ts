import { imageSize } from '../../lib/image-size.ts';
import {
  checkFolder,
  type FolderFile,
  LIMITS,
  never,
  OWNER,
  plainLine,
  type RepoFacts,
  type Showcase,
  svgSize,
} from './showcase.ts';

/**
 * Reading the projects from GitHub: one GraphQL request for the repositories pinned on his profile, in his order
 * (what his GitHub homepage shows: his own choice of what to show, at most six), each with its facts and its
 * `.showcase/` folder; then each picture that has to be looked at (a drawing's text, a still's header) by its own
 * blob. A pinned repository with no folder is shown plainly, by its name and description. Always on
 * the server or in a tool, never in a visitor's browser. Needs a token that can read public repositories.
 * No Next.js here: the caller passes the `fetch` it wants (the site's caches its answers; the tool's does not).
 */

/** A project as read: what GitHub knows, what its folder says, and where each of its files is. */
export interface ReadProject {
  facts: RepoFacts;
  /** what its folder says; null for a pinned repository with no showcase, which is shown plainly */
  showcase: Showcase | null;
  /** a plain project's line: its GitHub description, where the site may show it (showcase.ts `plainLine`) */
  plain: string | null;
  /** each file of the folder by name: its blob's id (what the file is, so its address never goes stale) and size */
  files: Record<string, { id: string; size: number }>;
  /** the picture's own size in pixels, so nothing shifts as it arrives */
  picture: { width: number; height: number } | null;
}
export interface ReadResult {
  projects: ReadProject[];
  /** folders that failed the check, and why: left out until they are fixed */
  left: Array<{ repo: string; errors: string[] }>;
}

/** `kept`: the address names a file by its own id, so its answer may be kept for good. */
export type Get = (url: string, init: RequestInit, kept?: boolean) => Promise<Response>;

const QUERY = `query ($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name url description isArchived isPrivate createdAt pushedAt
          owner { login }
          primaryLanguage { name }
          licenseInfo { spdxId }
          refs(refPrefix: "refs/tags/", last: 1) { nodes { name } }
          project: object(expression: "HEAD:.showcase/project.json") { ... on Blob { text } }
          folder: object(expression: "HEAD:.showcase") { ... on Tree { entries { name type oid object { ... on Blob { byteSize } } } } }
        }
      }
    }
  }
}`;

interface Node {
  name: string;
  url: string;
  description: string | null;
  isArchived: boolean;
  isPrivate: boolean;
  owner: { login: string };
  createdAt: string;
  pushedAt: string;
  primaryLanguage: { name: string } | null;
  licenseInfo: { spdxId: string | null } | null;
  refs: { nodes: Array<{ name: string }> } | null;
  project: { text?: string | null } | null;
  folder: { entries?: Array<{ name: string; type: string; oid: string; object: { byteSize?: number } | null }> } | null;
}

const headers = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'qijinxu-site-build',
});

/** One blob's bytes, by its id. */
export async function blob(repo: string, id: string, token: string, get: Get): Promise<Uint8Array> {
  const res = await get(
    `https://api.github.com/repos/${OWNER}/${repo}/git/blobs/${id}`,
    {
      headers: { ...headers(token), Accept: 'application/vnd.github.raw+json' },
      signal: AbortSignal.timeout(15_000),
    },
    true,
  );
  if (!res.ok) throw new Error(`GitHub ${res.status} for a file of ${repo}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** The facts GitHub holds about a repository, as the page uses them. */
export const factsOf = (
  n: Pick<Node, 'name' | 'url' | 'createdAt' | 'pushedAt' | 'primaryLanguage' | 'licenseInfo' | 'refs'>,
): RepoFacts => ({
  repo: n.name,
  url: n.url,
  created: n.createdAt.slice(0, 10),
  pushed: n.pushedAt.slice(0, 10),
  language: n.primaryLanguage?.name ?? null,
  licence: n.licenseInfo?.spdxId && n.licenseInfo.spdxId !== 'NOASSERTION' ? n.licenseInfo.spdxId : null,
  tag: n.refs?.nodes[0]?.name ?? null,
});

export async function readFromGitHub(token: string, get: Get): Promise<ReadResult> {
  const res = await get('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...headers(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { login: OWNER } }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const body = (await res.json()) as { data?: { user?: { pinnedItems?: { nodes?: Node[] } } }; errors?: unknown };
  const nodes = body.data?.user?.pinnedItems?.nodes;
  if (!nodes)
    throw new Error(`GitHub answered without the pinned repositories (${JSON.stringify(body.errors ?? null)})`);

  const out: ReadResult = { projects: [], left: [] };
  for (const n of nodes) {
    // (only his own, public and current; never one that may not be shown, pinned or not)
    if (!n?.name || n.owner.login !== OWNER || n.isPrivate || n.isArchived || never(n.name)) continue;
    if (typeof n.project?.text !== 'string') {
      out.projects.push({
        facts: factsOf(n),
        showcase: null,
        plain: plainLine(n.description),
        files: {},
        picture: null,
      });
      continue;
    }
    const entries = n.folder?.entries ?? [];
    const files = new Map<string, FolderFile>();
    const where: ReadProject['files'] = {};
    for (const e of entries) {
      if (e.type !== 'blob') {
        files.set(`${e.name}/`, { size: 0 });
        continue;
      }
      const size = e.object?.byteSize ?? 0;
      files.set(e.name, { size });
      where[e.name] = { id: e.oid, size };
    }
    files.set('project.json', new TextEncoder().encode(n.project.text));

    // the picture itself is read where it has to be looked at: a drawing's text, a still's header
    let picture: ReadProject['picture'] = null;
    try {
      const said: unknown = JSON.parse(n.project.text);
      const name = (said as { figure?: { file?: unknown } } | null)?.figure?.file;
      const at = typeof name === 'string' ? where[name] : undefined;
      if (typeof name === 'string' && at && at.size <= Math.max(LIMITS.svg, LIMITS.picture)) {
        const bytes = await blob(n.name, at.id, token, get);
        files.set(name, bytes);
        picture = name.endsWith('.svg') ? svgSize(new TextDecoder().decode(bytes)) : imageSize(bytes);
      }
    } catch {
      /* not JSON, or the file could not be read: the check below says so */
    }

    const checked = checkFolder(files);
    if (checked.ok && checked.project)
      out.projects.push({ facts: factsOf(n), showcase: checked.project, plain: null, files: where, picture });
    else out.left.push({ repo: n.name, errors: checked.errors });
  }
  return out;
}
