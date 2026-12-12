import path from 'node:path';
import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import { redirects } from './src/lib/redirects.ts';

// MDX (one file per writing note and per Work case, under content/). Turbopack needs the plugins by name (or by
// absolute path for the site's own: src/lib/mdx/rehype-site.mjs).
const withMDX = createMDX({
  options: {
    remarkPlugins: ['remark-gfm', 'remark-frontmatter', ['remark-mdx-frontmatter', { name: 'frontmatter' }]],
    rehypePlugins: ['rehype-slug', path.join(process.cwd(), 'src/lib/mdx/rehype-site.mjs')],
  },
});

const config: NextConfig = {
  // A second build beside the usual one (a tool or a test run that must not disturb a served build) names its own
  // folder: NEXT_DIST_DIR=.next-tools. Unset: Next's own .next.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // This project's own folder is the root (never a parent folder that happens to hold another lockfile).
  turbopack: {
    root: process.cwd(),
    rules: {
      // the engine's shader module: tools/glsl-loader.cjs strips its GLSL's comments and indentation from the bundle,
      // so the engine's chunk is lighter while the source keeps them; the programs are the same tokens. (A glob with a
      // `/` matches the project-relative path, hence the leading `**/`.)
      '**/landscape/engine/shaders.ts': {
        loaders: [path.join(process.cwd(), 'tools/glsl-loader.cjs')],
        as: '*.ts',
      },
    },
  },
  experimental: {
    // Fewer, larger client chunks on a first load: the App Router's defaults split the framework and the site's own
    // code into many small scripts; merging them costs nothing on a site this size and saves requests on every cold
    // visit (check:budgets gates first-load requests at 15).
    turbopackChunking: { minChunkSize: 200000, maxChunkCountPerGroup: 5, requestCost: 500000 },
  },
  outputFileTracingRoot: process.cwd(),
  // The pages read content/ at build time; the Projects page (revalidated hourly) reads it again on the server.
  outputFileTracingIncludes: { '/work': ['./content/**/*'], '/work/[slug]': ['./content/**/*'] },
  // Every page's canonical URL ends with a slash (/work/, /resume/); files (/resume.pdf) never do.
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  // The old site's URLs, as permanent 301s; /resume.pdf forwards to his career-kit PDF for now, as a 307.
  async redirects() {
    return redirects.map((r) => ({ source: r.from, destination: r.to, statusCode: r.forNow ? 307 : 301 }));
  },
  async headers() {
    return [
      {
        // the résumé opens in the tab and saves under his name, not as "resume.pdf"
        source: '/resume.pdf',
        headers: [{ key: 'Content-Disposition', value: 'inline; filename="Qijin-Xu-Resume.pdf"' }],
      },
      {
        // The stills, the inscriptions and the link-preview cards: a day in the browser, refreshed behind the scenes.
        source: '/:dir(scenes|images|og|inscriptions)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        // build-games hashes all four cuts into each filename. New art always has a new URL.
        source: '/games/:file([a-z0-9-]+-[a-f0-9]{8}-[ast]2?).webp',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
        ],
      },
      {
        // a project's own pictures (docs/SHOWCASE.md): each address carries the picture's own hash, so it is kept
        // for good; and a picture opened by itself can do nothing (an SVG is only ever an image here). After the
        // rule for every path, so this policy is the one that stands.
        source: '/showcase/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Content-Security-Policy', value: "default-src 'none'; style-src 'unsafe-inline'; sandbox" },
        ],
      },
    ];
  },
};

export default withMDX(config);
