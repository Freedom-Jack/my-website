# AGENTS.md

The standing rules for this site, for any agent or person changing it (Claude Code, Codex, Cursor, a human). This is the
one source: `CLAUDE.md` only imports it. Edit rules here, nowhere else. Read this file fully before touching anything.

## Read first, by task

| If you are…                               | Read                                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------- |
| Changing anything                         | this file, then [docs/DESIGN.md](docs/DESIGN.md) (design brief)                               |
| Redesigning anything outside the painting | [docs/PATH.md](docs/PATH.md): the way of working, its roles and its ledger                    |
| Changing words on a page                  | [CONTENT.md](CONTENT.md); new words in his voice go to [NEW-WORDS.md](NEW-WORDS.md)           |
| Touching the painting, band, a place      | [ENGINE.md](src/features/landscape/ENGINE.md)                                                 |
| Running, building, deploying              | [README.md](README.md)                                                                        |
| Journal entries or Work essays            | [CONTENT.md](CONTENT.md) and [the /post skill](.claude/skills/post/SKILL.md)                  |
| Showing a project on Work                 | [docs/SHOWCASE.md](docs/SHOWCASE.md), [the /showcase skill](.claude/skills/showcase/SKILL.md) |
| Writing Next.js code                      | the managed block at the bottom of this file, then `node_modules/next/dist/docs/`             |

## The site

Qijin Xu's personal site: Lead AI/ML Architect, CGI AI Center of Excellence. Next.js 16, React 19, strict
TypeScript, a hand-written WebGL2 painting, deployed on Vercel.

For design decisions, follow [the current brief](docs/DESIGN.md). Keep the ink landscape in the header. Navigation,
typography, page structure, components and motion are open to review. When judging a proposal, try the page with and
without it on a laptop and phone, including with motion off. Check that Work and Résumé are easy to find and that
the welcome still works after months without updates.

## Current implementation and earlier feedback

The header follows the handscroll from Home through About, Work, Journal and Résumé to Contact.
Use the same order for keyboard focus and for the six entries in `SCROLL_MAP`. Only the header changes pages.
On a short move, the landscape travels to its neighbour. A longer jump dissolves between its endpoints.
Each page’s text appears at its reading position at once. Work and Résumé hold the professional material.
Reading Home reveals the far bank as the mountain recedes into the paper. The mist at the edges fades with
its painting on a jump. Check the folded Home through the first wheel, a full descent and the return.
Test Work and Résumé twice in both directions.
Short Journal entries live in `content/journal.ts`. Work contains the dated selection, essays and Questions.
See [the brief](docs/DESIGN.md) and [the author guide](CONTENT.md).

The rest of this section describes the previous edition. Use it to understand past choices. The design brief takes
precedence over earlier visual and interaction decisions, including the pan between pages.

Today each page has a place on one handscroll. The pan uses each page's `stretch` in
`src/features/landscape/places.ts`. A place has a figure set in `engine/sets/` and its own stills.

Between the places the scroll is never empty (`engine/sets/reach.ts`): a rest pavilion and walkers on the way down
from his mountain, boats going down the river to the town, a hamlet, fishermen and a far sail where the river opens
into the lake, farmers on the terraces, and on the crossing a sail, a boat and the far landing the ferry is bound
for, someone waiting there. Small things, far apart, in the town's own kit: a new place brings its own reach.

Two rules for the painting, Jack's (2026-11-22): the whole scroll is coherent, one painting in one hand; and every
place is a picture of its page. Design the scroll from those two, never place by place.

The scroll today, left to right, in the nav's order, one river running through it: his mountain, the river's source,
the traveller on his way up (Home); the valley under it where he lives, his walled house among old trees on the
river's far bank, his boat at the steps (About); the river town where the work gets done (Projects, at `/work/`); the pavilion on the
still lake where he writes (the Journal, at `/writing/`); the terraced fields of his record (Résumé); the ferry at the crossing that
brings you over to meet him (Contact); the 404's lone peak lies off the map. Every place's mountains are in the same
ink and azurite, and every place's figures are at one scale and in one hand: small, pale, fine. A new place is built
from the kit the others are drawn with (`engine/sets/market.ts` exports the town's houses, walls, trees, boats and
people; About's `retreat.ts` is made of them), never from new, larger or heavier drawing: two Abouts drawn that way
(a study in pines, a house in a bamboo grove) were "ugly" and "not coherent with the rest of the scroll" to Jack. A
new page gets its own stretch in the nav's order (`places.ts`, `engine/compose.ts`, a set in `engine/sets/`); the
sets written before it stay as they are and are placed east by `shift` (`engine/sets/index.ts`).

How the painting meets the page today: at a page's top it is a band across the top of the window, the header on its
sky. Over the last of its height it goes into mist, and the page begins there, where it has just become the paper:
the page's title stands at the painting's foot, one picture with it, and the page's opening (title and first line)
is whole in the first window (`--band-mist`, `--band-flow`). On a laptop (62rem wide and up, in a window 34rem tall
or more) the opening is lifted a little into the painting's foot, so the title stands just under the middle of the
window and no longer near its foot: its first line begins in the last sixth of the painting's box, in a bank of the
mist gathered at the painting's lower left, so nothing painted lies under the letters (the wide `--band-flow`,
`--open-mist`, `.band__mist::before`: a gradient over the painting, never a mask on it; a post's centred head has
its bank in the middle). Narrower (a tablet upright, a phone) the title stands right under the painting. As the
page is read the band does not stay on top: over the first stretch of the scroll it sinks into the paper and becomes
the page's background (it grows a little and a veil of the paper comes up over it: `--band-grow`, `--band-veil` in
`src/styles/tokens.css`, `src/styles/band.css`). From there it lies faint behind the words and unrolls west as the
page is read. The veil's strength and the labels' ink (`--ink-3`) are set together so that the faintest text still
reads on the darkest of the painting (an e2e check, which also samples the opening's words where they stand in the
mist). Where nothing may move (no scroll timelines, reduced motion, "Still the landscape") the band stands at the
page's top and leaves with it. Home alone carries an inscription in its sky (a few columns of brush script with the
seal, the line in English beside it; in a short window it is drawn smaller, so its seal always ends above his name).
The engine paints the band live at 1200 px and up; below that, and before the engine is live, it shows stills cut
from the engine (`public/scenes/band/`). Its numbers live in `src/features/landscape/band.ts`, the `--band-*` tokens
and `tools/build-band.ts`. This is current layout and open; changing it means changing those, `band.css`,
`shell.css` and the engine's framing (`engine/compose.ts`), then cutting the stills again (a change to the styles
alone needs no new cut).

The body's shared language (leaves, ledgers, scene covers, figures, buttons) is `src/styles/leaves.css`; the arrow
and a way on are in `src/styles/prose.css`. Two shared pieces came from Jack's requests on 2026-12-02.

- A list a page keeps is a ledger (`.ledger`, `.ledger__head`, `.ledger__row`, `.ledger__to`): its rows lie on one
  sheet of the lighter paper, so the painting behind the page never runs under a row's words (rows straight on the
  page "blend into the background"). A row is ruled off by a hairline drawn in from the sheet's edges; the row that
  is taken (under the pointer, focused, or the open one) wears one stroke of the brush at its head and a breath of
  azurite, and its mark moves on. Projects' album and its "At scale" list and the Journal's list are ledgers; the
  sheet, the rules and the taken row are the site's, a row's columns its page's. Nothing but the sheet's own colour
  lies under a resting row's words (the hairlines are images on a border, the stroke and the wash hidden until the
  row is taken), so the a11y check can tell their contrast from the styles; keep it so, or that check samples
  pixels for every word on the sheet and gives up past 45.
- The arrow is one drawing (`components/ui/Arrow`), and today it is not an arrow: a small chevron cut by the brush (two
  flicks that meet in a point, no shaft), as tall as the capitals it follows, the same whether the link stays on the
  site or leaves it; whatever takes it (a link or button under the pointer or focused, a ledger's row) moves it on a
  little. A way on (`components/ui/Go`, or `Way` inside a client component: `.go`) is its words, underlined as every
  link on the site is, and the mark after them; a row that leads somewhere carries the mark at its end. No arrow typed
  as a character, no second drawing of one, no hover rule of a page's own for it: a page sizes the mark by giving it a
  font-size, nothing else. Two arrows with shafts came before it and he rejected both, and of three directions shown as
  pictures (an arrow in a ring, a plain compact arrow, links with no arrow) he said "it is a bit better but still
  weird"; the chevron is built and awaits his verdict ([docs/DIRECTION.md](docs/DIRECTION.md)). The current site uses one shared drawing.

A page stands alone: no page links on to another in its body, and nothing in the painting is a link. The header is
the way to every page, and says which page this is: the current place's word is heavier, in full ink, with one stroke
of the brush under it (on Home the stroke is under his name; `src/styles/shell.css`). Its row gives way by itself
on a narrow window, whatever the places are called (two pages renamed with longer words once put "About" on the seal
and on his name): under 30rem the seal alone is the way home and the places are spread evenly between the seal and
the Ask; above that his name falls out of sight when there is no room for it beside them. An e2e check walks the
widths from 320 px. One exception to a page standing alone, Jack's (2026-12-01): Home's Games, whose games each lead to Contact. The footer is the painting as one handscroll, open at this page's place
(`src/components/layout/ScrollMap.tsx`): one strip on its mount, wound on its own two rollers, which are as thick as
what is wound on each; it rolls sideways under the hand, and each place's name stands under it. A press on a place
changes the page and keeps the reader at the footer, the scroll rolling to the new place
(`src/features/navigation/`). The place is marked by the mist: the whole strip lies under a mist of the paper, and
over this page's place it is lifted, so the painting stands clear and in colour there and goes back into the mist on
both sides (under the pointer a place's mist thins); its name takes the header's stroke. No frame, no second pair of
rollers. Then the colophon, kept low: its words on one line where there is room, the build stamp under them ("Still
the landscape", email, seal at the right).

The top and the footer are one cut of one painting: `npm run build:band` cuts every page's stills and the footer's
strip (a low-density copy of the same stages) in one run, and every address of those files carries that cut's tag
(`src/features/landscape/band-files.ts`), so a browser can never show an old strip under a new page.

What Jack has disliked before: a "webinar" look, bold brush bars, washing the painting out white behind the text,
birds, cherry blossom (both are out of the painting now: no blossom tree, no petals, no birds), colour themes, anything large lettered on the painting, his name in the painting, his
photograph, a site that is all about work, "downstream" links at a page's end, a footer that repeats the header,
the painting staying on top of the page while it is read (a band, or a ribbon under the header), the painting as the
background from the very top of the page (sheets of paper lying on it), a roller standing at the window's edge,
the page's title at the bottom edge of the first window under the painting ("at the very end of the view ... not
good looking"), and then the title moved up to the painting's foot ("the text is too bottom, which gives a bad eye
moving and positioning ... it needs to be redesign"), and then the redesign that answered it, a page opening on its
words high at the left with the painting beside them ("it looks horrible, it nows back to stage 1. Please just
enhance it on the previous version"), not being able to tell which page he is on once the page is
read, "gaps between the sections" of
the scroll, a tall colophon ("why is the height so tall?"),
components that say nothing about him (a sheet of paper to paint on, his hobbies as carved seals: "meaningless"),
a page's place out of the nav's order on the scroll (About was once put west of Home), a square frame as the
footer's "you are here" ("not art enough"), two extra rollers on the footer's scroll ("you're having like two
scrolls"), a footer press that lands at the top of the next page ("looks awful"), the footer's painting differing
from the top's, a Writing page of plain leaves with a 4:5 card ("not good looking, and not helpful"), topic chips,
a grid of covers and a slide carousel ("all look cheap"), words that move under the eye while they are read ("very
difficult to read"), notes unrolled sideways ("why is it side way"), numbered rows ("the rows dont use indexes"), a filter over the
list rather than at its side, a filter that makes the page longer when it opens ("not good looking"), a note's words
off-centre beside a rail ("not centered contained"), a reading column that reads thin and sparse, a note's page
retuned by measures alone ("still look relatively the same"), a filter on the Journal at all (after three: "just get
rid of the filter"), the name Notes ("sounds weird"), a page of a few things stacked down the window with empty paper
between them (Contact: "looks very empty"), a list's rows lying straight on the painted page ("not very show up, kind
of like blend into the background"), the old plain arrow (a hairline with an open chevron: "give it a better look"),
and then the arrow that replaced it (a fine line with a small flicked head, a link's rule running into it: "I really
dont think it is a nice design"), and after it an arrow in a ring, a plain compact arrow and links with no arrow,
shown as pictures ("it is a bit better but still weird").

## Hard rules (most are checked in CI)

- No phone number anywhere (pages, PDF, JSON, comments). No location at all: no street address, not even the city,
  the province, the country he lives in or his time zone (his word, 2026-12-01; `check:compliance` and the smoke
  spec look for the city). No PMP.
- Public email: qxjack@gmail.com.
- Visible name is "Qijin Xu", never with "(Jack)" in it. "Qijin (Jack) Xu" only in titles and search data.
- Chinese appears only as drawings: the 徐 seal and Home's inscription (`content/inscriptions.ts`,
  `public/inscriptions/home.svg`), each drawn as paths, and Home's written piece (`public/inscriptions/written/`,
  pictures cut from the same face's outlines). No Chinese text and no CJK font in any page or file. Show Jack any new
  Chinese line (with pinyin and meaning) before using it. One exception, his (2026-12-02): on Home's Games, a Chinese
  game's picture carries its own title as its publisher drew it (pictures only, never text).
- Never link or publish the old résumé file; its old address redirects to `/resume/`. The résumé's PDF is his own
  career-kit PDF, linked where it lives (`pdfHref` in `content/pages/resume.ts`); the site's `/resume.pdf` forwards
  there for now (a 307), and `public/resume.pdf`, the page's own print, stays generated and gated as the fallback.
- Launch gate: the old résumé PDF is still in this repo's git history. Before qijinxu.com goes public, the history is
  purged (or the repo goes private), and only then is `career-kit` (once `job-application`) made private. Until then
  no page links to this repository. `check:compliance` and `check:links` fail on such a link while `showSourceCode`
  in `content/site.ts` is false.
- `career-kit` is never listed, under either name: its public history holds the old résumé's phone number (found
  2026-12-01; the files it holds today are clean). It stays off Projects until Jack has cleaned that history or made
  the repository private, and says so (`never` in `src/features/projects/showcase.ts`). Its one link is the résumé's
  PDF, on his word (2026-12-02: "I will update the career kit resume, right now just link it"), told that the link
  leads to that history and that the PDF's header names his city. Link nothing else of it.
- Never bypass the corporate web filter. Never change system, security or TLS settings.
- Every fact, figure and claim about Jack comes from `content/` (the résumé, the pages, the cases). Never invent one.
  New words in his voice go into [NEW-WORDS.md](NEW-WORDS.md) for his approval; a post's words are approved post by
  post, as a draft he reads before it is published (`/post`). A post's facts come from him: his own words, commits, code and
  docs, and never from his employer's or a client's work. Search and AI data say only what the page says: no hidden
  text, no instructions to AI agents.

## Performance (not negotiable)

Fast and smooth everywhere, with the painting running. On Jack's laptop: no scroll lag, never a frozen tab. On a phone
(390 px, CPU 4× slower, slow 4G): LCP ≤ 2.5 s, CLS ≤ 0.05, no task over 100 ms, INP ≤ 200 ms, under 2 % of scroll
frames over 20 ms. Lighthouse mobile ≥ 95, desktop ≥ 99. Nothing runs when nothing moves. Design for this from the
start, and never buy speed by cutting the beauty. Measure with `npm run check:budgets` on a QA build, on the real GPU,
with the machine quiet (CI doesn't run it). It covers loading, a scroll, the Ask door and the travel between pages, on
a phone and on a laptop, and the idle page. The numbers above are the bar and fail the run; the rest (byte sizes, font
counts, FCP, Speed Index, TBT, heap, the still's time) are guides, and master already misses four of them (the
baseline is in PR #36's description). Add new pages to its route list.

What every page carries is paid on every page. Keep a page's HTML under about 14 KB compressed: past that the first
paint waits one more round trip, and Lighthouse's mobile score loses a point or two (Home sat at 94 so). A server
component's markup is sent twice, as HTML and again in React's page data, so nothing heavy is written out inline in
one: the seal is drawn once (`components/layout/InkDefs`, a client component for that reason) and every seal refers
to it, and the footer scroll's mist is laid by the stylesheet from one number a place. A list that grows draws one
page of itself and keeps the rest in an index made at build time, which the browser asks for only on use (the Journal:
`/writing/notes.json`, `features/writing/properties.ts`).

What the first screen does not need is not asked for with it. `loading="lazy"` alone does not see to that: a browser
asks for a lazy picture thousands of pixels before the window reaches it, and a newly opened one (which is how
Lighthouse measures) further still, so on a phone a lazy picture anywhere down the page is fetched with the first
screen's and counted against it. What every page carries and the first screen does not show waits for
`afterFirstScreen` (`src/features/chrome/first-screen.ts`: the page has loaded, and a beat): the footer scroll's
strip (`ScrollMap`, which then asks for it as the tail nears) and the strip a page change flies past. It took the
pages that carry little else from 96 to 97 on a phone.

## Deployment (Vercel)

Vercel builds every pushed branch as a preview; a push to `master` deploys production. Old addresses redirect with 301s
(`src/lib/redirects.ts`). Versions are exact pins, checked as the latest stable on the day.

## Tests

Tests serve the site, not a design: rewrite or delete any test that only guards a layout or feature being replaced.
Keep the hard-rule checks: `check:compliance`, `check:links`, the résumé PDF gate, the content schemas and the smoke
spec's hard rules on the rendered pages. Today the layout-bound ones are the band tests (e2e and unit), the Ask,
pieces and writing specs, and parts of the smoke, a11y and navigation specs. The inscriptions are drawn by a tool kept outside
the repo (it needs the brush face's outlines); a changed line means drawing its file again. Home's written piece is
cut by a second tool beside it, also outside the repo (it holds the characters): for each sheet, a picture of the
finished writing in the painting's wash and the numbers the brush follows stroke by stroke
(`public/inscriptions/written/`, `src/features/home/written.json`). Two pieces are built for a comparison, the poem's
two lines and a title of its last two characters (xú xíng): `NEXT_PUBLIC_HOME_WRITTEN=title` at build time picks the
title (`src/features/home/piece.ts`), and the switch goes once Jack has chosen. Engine, place and band-number changes also trip
`build:band -- --check` in `npm run ci` (its hash does not cover the CSS), and a changed title trips CI's
`build:og -- --check`: re-cut them once the change settles.

## Working with Jack

- He's not a designer and speaks in feelings. He wants you to lead the art and judge beauty.
- Questions are not instructions: answer first.
- Show him a running preview before anything ships (`npm run preview`, a QA build on port 3106; run it in a Terminal
  tab so it stays up).
- Tell him when work is done, in plain English.
- The repo is public: pushing publishes. `master` deploys production, so never push to it. Commit only when he agrees.
- Screenshots and scratch files go outside the repo.
- Art references: official sources only; never proxies, caches or mirrors past the corporate filter.

## Code

- `content/`: every word ([CONTENT.md](CONTENT.md)). `content/resume.json` is the one source of the résumé page,
  the PDF and the JSON-LD. Words waiting for Jack's approval: [NEW-WORDS.md](NEW-WORDS.md).
- `src/app/`: thin routes. `src/features/<feature>/`: components, logic and CSS. `src/components/`: shared.
  `src/styles/`: global CSS. `src/lib/`: pure helpers.
- `src/features/landscape/`: the painting. Read [ENGINE.md](src/features/landscape/ENGINE.md) before changing it.
- `src/features/projects/`: the open projects on Projects. Each project shows itself through a `.showcase/` folder
  in its own repository, in one format ([docs/SHOWCASE.md](docs/SHOWCASE.md)): `showcase.ts` is the format's rules,
  `content/projects/snapshot.json` and `public/showcase/` the site's committed copy. Nothing in `src/` names a project.
- Home's game pictures (`src/features/home/game-art.json`, `public/games/`) are cut by `tools/build-games.ts` from
  each publisher's own art (a store's picture, the game's own site or its own channel), whose originals stay outside the repo: the
  original art, not a later update's, with the game's name on it, Chinese for the Chinese games and English for the
  rest (his words, 2026-12-02). At rest the Games leaf holds a folding screen of them, a narrow ink-washed panel of
  each game's art; Home borrows no other page's picture (Jack, 2026-12-02: not Contact's ferry).

## Commands

Node 24 (`.node-version`; if `npm` is missing, prefix `PATH="$HOME/.local/share/fnm/aliases/default/bin:$PATH"`).

- `npm run dev`, `npm run build`, `npm start`, `npm run preview`
- `npm run ci`: type-check, lint, format, unit tests, landscape and seal detail checks
- `npm run test:e2e`: Playwright against a QA build on port 3100
- `npm run check:compliance`, `npm run check:links`, `npm run check:budgets`
- `npm run build:band`, `build:og`, `build:pdf`, `build:ask`: regenerate assets from a QA build
  (`NEXT_PUBLIC_INK_QA=1 npm run build && npm start -- -p 3100`)
- `npm run build:desk` regenerates the calligraphy detail for About from the inscription.
- `node tools/post.ts commits|figure|check|linkedin` helps with Work essays only. See [CONTENT.md](CONTENT.md).
- `node tools/showcase.ts check <folder>|snapshot [--from <dir>]`: a project's showcase and the site's copy of them
  (the `/showcase` skill); `node tools/showcase/figures.mjs --out <dir>` draws the drawings again
- `node tools/build-games.ts --from <folder of originals>`: Home's game pictures
- Ports: 3006 dev, 3100 QA build for tools and tests, 3106 Jack's preview.
- Gotcha: a build into another folder (`NEXT_DIST_DIR=.next-x`) rewrites `tsconfig.json`; restore it with
  `git checkout -- tsconfig.json` or `format:check` fails.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Git attribution

Omit automatic AI co-author trailers, attribution footers, and session links from commit messages and pull request titles or descriptions. Preserve existing authorship and human co-author credits.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
