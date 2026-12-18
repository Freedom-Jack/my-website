import path from 'node:path';
import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import { reviewing } from './content/personal.ts';
import { draftOnlyPictures } from './src/lib/draft-pictures.ts';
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
    turbopackChunking: { minChunkSize: 200000, maxChunkSize: 600000, maxChunkCountPerGroup: 5, requestCost: 500000 },
  },
  webpack(config, { dev, isServer, webpack }) {
    // Use the same comment stripping before TypeScript compilation with either bundler.
    config.module.rules.push({
      test: /[\\/]landscape[\\/]engine[\\/]shaders\.ts$/,
      enforce: 'pre',
      loader: path.join(process.cwd(), 'tools/glsl-loader.cjs'),
    });
    if (!dev && !isServer) {
      // V8 can compile the initial chunks while they download, avoiding a synchronous burst at startup.
      // Keep the line comment through minification, before hashing immutable URLs.
      config.plugins.push(
        new webpack.BannerPlugin({
          banner: '//# allFunctionsCalledOnLoad',
          raw: true,
          entryOnly: true,
          test: /\.js$/,
          stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 1,
        }),
      );
    }
    return config;
  },
  outputFileTracingRoot: process.cwd(),
  // Work can also read these files at request time if live revalidation is enabled.
  outputFileTracingIncludes: { '/work': ['./content/**/*'], '/work/[slug]': ['./content/**/*'] },
  // Every page's canonical URL ends with a slash (/work/, /resume/); files (/resume.pdf) never do.
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  // The old site's URLs, as permanent 301s; /resume.pdf forwards to his career-kit PDF for now, as a 307.
  async redirects() {
    return redirects.map((r) => ({ source: r.from, destination: r.to, statusCode: r.forNow ? 307 : 301 }));
  },
  // A Journal draft's picture is a file in public/, which answers at its address in any build. Outside a review
  // build that address leads nowhere (a 404) until the entry is published.
  async rewrites() {
    const withheld = reviewing ? [] : draftOnlyPictures();
    return {
      beforeFiles: withheld.map((source) => ({ source, destination: '/withheld/' })),
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        // Old case demos remain available from their original addresses.
        source: '/craft/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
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
        // Content-hashed game art. Strips may change independently of the full-size images.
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
