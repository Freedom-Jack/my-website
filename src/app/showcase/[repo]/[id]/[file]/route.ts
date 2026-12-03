import { site } from '@content/site';
import { blob, type Get } from '@/features/projects/github';
import { filmIs, LIMITS, never, stillOf, svgErrors } from '@/features/projects/showcase';
import { imageSize } from '@/lib/image-size';

/**
 * A project's own picture, served from this site's address (docs/SHOWCASE.md): /showcase/<repo>/<id>/<file>, where
 * <id> is the file's own id in its repository (its blob): what the file is, not what it is called, so an address
 * never goes stale and is kept for good. The visitor's browser never calls GitHub.
 *
 * Only while the page reads GitHub (content/site.ts `showcaseLive`, a GITHUB_TOKEN). The committed copy's pictures
 * are plain files (public/showcase/<repo>/<hash>/), which are served before this route is ever asked.
 *
 * What is served is checked again here, by what it claims to be: a drawing by the drawing's rules (and
 * `<name>.still.svg` is the same drawing at rest), a still by its header and size, a film by its kind and size.
 * Anything else is a 404. A film answers a byte range, as a phone's player asks.
 */
const TYPES: Record<string, string> = {
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  webm: 'video/webm',
  mp4: 'video/mp4',
};

/** A file named by its own id never changes: kept for good. */
const get: Get = (url, init) => fetch(url, { ...init, cache: 'force-cache', next: { revalidate: false } });

const gone = () => new Response(null, { status: 404 });

export async function GET(req: Request, { params }: { params: Promise<{ repo: string; id: string; file: string }> }) {
  const { repo, id, file } = await params;
  const token = process.env.GITHUB_TOKEN;
  if (!site.showcaseLive || !token) return gone();
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo) || never(repo)) return gone();
  if (!/^[0-9a-f]{40}$/.test(id) || !/^[a-z0-9][a-z0-9._-]{0,70}$/.test(file)) return gone();
  const ext = file.slice(file.lastIndexOf('.') + 1);
  const type = TYPES[ext];
  if (!type) return gone();

  let bytes: Uint8Array;
  try {
    bytes = await blob(repo, id, token, get);
  } catch {
    return gone();
  }

  if (ext === 'svg') {
    if (bytes.byteLength > LIMITS.svg) return gone();
    const text = new TextDecoder().decode(bytes);
    if (svgErrors(file, text).errors.length) return gone();
    bytes = new TextEncoder().encode(file.endsWith('.still.svg') ? stillOf(text) : text);
  } else if (ext === 'webm' || ext === 'mp4') {
    if (bytes.byteLength > LIMITS.film || !filmIs(file, bytes)) return gone();
  } else if (bytes.byteLength > LIMITS.picture || !imageSize(bytes)) return gone();

  const headers: Record<string, string> = {
    'Content-Type': type,
    'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    'X-Content-Type-Options': 'nosniff',
    'Accept-Ranges': 'bytes',
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '');
  if (range && (range[1] || range[2])) {
    const size = bytes.byteLength;
    const from = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const to = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (from > to || from >= size)
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(new Blob([bytes.slice(from, to + 1) as BlobPart]), {
      status: 206,
      headers: { ...headers, 'Content-Range': `bytes ${from}-${to}/${size}` },
    });
  }
  return new Response(new Blob([bytes as BlobPart]), { headers });
}
