# Qijin Xu’s personal site

The header follows one handscroll through Home, About, Work, Journal, Résumé and Contact.
Only the header changes pages. Adjacent places share a travelling view. Longer jumps dissolve directly.
Scroll down on any page to see the landscape grow and fade into the paper. Scroll back to restore the opening.
Professional material lives on Work and Résumé.

Next.js 16 · React 19 · TypeScript (strict) · MDX · zod · a hand-written WebGL2 engine · Vitest · Playwright ·
Vercel. Versions are pinned exactly in `package.json`.

## Run it

Node 24 (`.node-version`):

```bash
npm ci
```

```bash
npm run dev
```

Work uses a dated selection of four projects in `content/projects/selection.ts`, the committed showcase snapshot and
its local drawings. The default build needs no GitHub token. See [CONTENT.md](CONTENT.md) before refreshing the snapshot.

| Command                          | What it does                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                    | local development server on 127.0.0.1:3000 by default, including draft text                                         |
| `npm run build`, `npm start`     | production build (Webpack) and server. Use the loopback address below for local review.                             |
| `npm run preview`                | Local review build, including draft text, on 127.0.0.1:3106                                                         |
| `npm run ci`                     | type-check, lint, format check, unit tests and checks of the landscape and seal detail                              |
| `npm run typecheck`, `lint`      | the first two of those on their own                                                                                 |
| `npm run format`                 | Prettier, writing (`format:check` only checks)                                                                      |
| `npm test`, `npm run test:watch` | unit tests (Vitest)                                                                                                 |
| `npm run test:e2e`               | Playwright against a QA build on port 3100                                                                          |
| `npm run check:compliance`       | the hard rules over the sources and the built pages                                                                 |
| `npm run check:public`           | Check a served production build for review text, stray links and professional content. Use `-- --qa` on a QA build. |
| `npm run check:links`            | checks local links and anchors on port 3100 and validates external URLs without visiting them                       |
| `npm run check:budgets`          | the speed check: Lighthouse, a phone, a laptop, the idle page (`-- --write` stamps `content/measured.json`)         |
| `npm run build:pdf`              | prints `/resume/` to `public/resume.pdf` (needs a build on 3100)                                                    |
| `npm run build:band`             | the painting's still images (needs a QA build on 3100; `-- --check` in CI)                                          |
| `npm run build:desk`             | build the detail of the calligraphy for About. The `--check` option verifies the sources and output.                |
| `npm run build:og`               | cards from a QA or production build on 3100 with Playwright Chromium. CI uses `-- --check` without a browser.       |
| `npm run build:ask`              | the Work question index (needs a build on 3100). Pass `-- --check` to compare without writing.                      |
| `node tools/post.ts <command>`   | utilities for the long essays on Work. Add short Journal entries directly to `content/journal.ts`.                  |

For tests and asset tools, build with `NEXT_PUBLIC_INK_QA=1` and start on port 3100. On PowerShell run

```powershell
$env:NEXT_PUBLIC_INK_QA = '1'
npm run build
npm start -- --hostname 127.0.0.1 -p 3100
```

On a POSIX shell use `NEXT_PUBLIC_INK_QA=1 npm run build && npm start -- --hostname 127.0.0.1 -p 3100`.
Stop the server before rebuilding. To check the public version locally, unset `NEXT_PUBLIC_INK_QA`
(`Remove-Item Env:NEXT_PUBLIC_INK_QA` in the same PowerShell), rebuild, start and run `npm run check:public`.
This is a local test. Keep review builds and unapproved words off public hosts.

The dev server uses Turbopack. The production and preview scripts select Webpack to attach an optional
compile hint to startup scripts before hashing. Both use the same shader loader. The source fonts and their licences stay together in `src/app/fonts/`. PostCSS inlines the two faces once in
the shared stylesheet so the first text layout can use them.

## Where things are

- Words: `content/`, explained in [CONTENT.md](CONTENT.md). Words waiting for approval: [NEW-WORDS.md](NEW-WORDS.md).
- Pages: `src/app/` (thin routes) and `src/features/<feature>/` (Home, About, Work, Journal, Résumé, Contact).
- The painting: `src/features/landscape/`, explained in [ENGINE.md](src/features/landscape/ENGINE.md). How it meets
  the page: `src/components/layout/Band.tsx`, `src/styles/band.css`.
- Shared styles: `src/styles/` (tokens, base, band, shell, prose, leaves).
- Tests: `tests/unit/` and `tests/e2e/`. Tools: `tools/`.
- CI: `.github/workflows/ci.yml` runs on every pull request and every push to `master`.
- Rules for anyone changing the site, person or model: [AGENTS.md](AGENTS.md) (Claude Code reads it through CLAUDE.md).

## Deploying

Vercel builds every pushed branch as a preview. A push to `master` deploys production. Keep work local until approved. Read the privacy gates
in [AGENTS.md](AGENTS.md) before a release. Legacy redirects live in `src/lib/redirects.ts`.
