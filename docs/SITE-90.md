# Site 90 · Start here

**First task for Claude Code** — When asked to begin, implement the About reading order in round 1. Show one running comparison and pause for Qijin's decision. This branch already contains the A9 site. The proposed About layout has only been tried in the browser. It is yours to implement.

**Status, 15 December 2026** — Rounds 1 to 5 have been worked through in this branch's working tree. About now introduces the person before the marks. A picture that only Journal drafts use is withheld from an ordinary build. The header row and About's marks hold at larger text on a phone, and a cover reopens from the keyboard right after Escape. What remains needs the owner or readers: approval of the review copy in [NEW-WORDS.md](../NEW-WORDS.md), a first Journal entry with a real date, the reader session, and a check on a physical phone and in Safari. Rubric rows that depend on readers are pending and no score has been stated. Start a new session from those open items, not from round 1.

## What a good visit feels like

Qijin should feel comfortable sending the site to someone he met yesterday. Six months later it should still feel like him. The visitor pauses over the landscape, picks up one specific thing Qijin cares about and has something to talk to him about. A visitor with a professional question can go straight to credible work and his current role from any page.

Spend the artistic effort in two places. First, the reader travels within one painting and watches it soften into paper. Second, the reader can follow one detail and discover why it mattered, for example by opening the game cover and finding its original title. Keep the text self-sufficient. A visitor who skips every interactive detail should still meet Qijin. Let Work carry the evidence of his ability.

## Start on the right version

- Use this checkout or a branch descended from `codex/site-90`. Its A9 source commit is `f43ebd88a8ba4d8c659b9605aa5bf9983e24d1c1`, based on `c896938365c2ddaf4a3ccc06720b17aa88f2ff6c`. That parent was the live baseline during research. Starting from it alone loses 215 A9 changes including 52 added files. No other machine or chat is needed.
- Check `git rev-parse --show-toplevel`, `git branch --show-current`, `git rev-parse HEAD` and `git status --short -uall`. A shallow clone can use the files directly. Look for `content/personal.ts`, `content/journal.ts`, `src/features/home/GameShelf.tsx`, `tools/check-public.ts` and `--band-settle: 1.16` in `src/styles/tokens.css`. Inspect any later work before touching it. Keep the author's files, staged changes, running previews and untracked work intact. Save comparison material and working notes outside the repo. Avoid reset, clean, bulk restores, old patches or a project snapshot refresh.
- Read [AGENTS.md](../AGENTS.md), [the current design brief](DESIGN.md), [README](../README.md), [the content guide](../CONTENT.md) and [the review list](../NEW-WORDS.md). Earlier implementation notes about Games leading to Contact, footer navigation and a global Ask describe a past edition. Use the current six-place brief. Before writing Next.js code, read the relevant installed guides in `node_modules/next/dist/docs/app/`. For round 1 start with `getting-started/css.md`, `getting-started/layouts-and-pages.md` and `guides/testing/playwright.md`.
- Use Node 24 (see `.node-version`) and `npm ci` in a fresh checkout. For visual tests use the project's own Playwright Chromium, installed with `npx playwright install chromium` if missing. The default Work selection runs from the snapshot in this branch. No credentials or copied environment files are needed.
- Communicate with Qijin in Chinese unless he asks otherwise. Keep repository and site text in English. Work in rounds of up to 60 minutes. Provide the first comparison early, ideally within 20–30 minutes. Stop after the round and wait for explicit continuation. If given feedback, handle it before advancing.
- The owner authorized this public **source handoff**, including the review material. All review and draft flags still apply to the website. No approval of wording, dates, images, claims or deployment follows from the transfer. Keep new proposals private until approved. Run review builds on loopback. Do not make a public preview, send material to readers, commit, push, merge or deploy without a further request. [vercel.json](../vercel.json) disables automatic deployment for this exact handoff branch only. Another branch does not inherit that exclusion for its own name.

## What went wrong before

1. **The comparison kept changing.** "The old opening" referred to different scales, scroll positions and builds. Match viewport, motion preference, scroll position, fonts, content mode and page before judging a change. Compare against A9 and the last accepted candidate.
2. **Local polish displaced the point of a visit.** The calligraphy interaction works. At 390 × 844, it pushes the first sentence about Qijin's reading below the fold. Showing the same cover in two places also costs attention. Change this reading order before adjusting any other ornament.
3. **The more personal version was a review build.** Home, About and Contact have different wording in a normal build. Journal has zero visible entries there and four examples in review. Measure the ordinary version first. A beautiful demo cannot settle which words the author will stand behind.
4. **Verification answered a different question.** Browser checks can show a clipped word, a jump or a lost selection. Only the owner can say whether the composition is better. Only fresh readers can show what they remember. Keep these three results separate.

## Preserve these decisions

- The header, keyboard order and `SCROLL_MAP` agree on Home → About → Work → Journal → Résumé → Contact. Journal stays at `/writing/`. The header alone changes the six main places. Keep deep links, inline reading, PDF and external references. No navigation hidden in the painting.
- Keep the split header, small signature, seal, Su Shi inscription, fonts and blue landscape. On desktop Home the name started near y=699 at 1440 × 900 and y=604 at 1512 × 777. Preserve the 70–80% landscape opening there. Portrait phones have a separate crop and can reveal the folded covers. Inner pages have their own proportions.
- Keep the gradual, reversible descent into paper and A9's 1.16 endpoint. Adjacent places travel along the scroll. Longer jumps dissolve directly together with the edge mist. Text settles immediately. Travel can be interrupted. Pause and reduced motion keep a readable still. Leave the engine alone in round 1. Read [ENGINE.md](../src/features/landscape/ENGINE.md) before any future work there.
- Avoid a large name, a surname lesson as the introduction, new slogans, a global sales pitch, scroll capture, entry overlays, paragraph animations, new dependencies or tracking. Keep professional content in Work and Résumé. Preserve all privacy, script, attribution and résumé restrictions in AGENTS. Source every fact from existing content or verified author input. New authorial copy requires individual review in NEW-WORDS.

## Round 1 · Meet the person before studying the poem

Use the existing factual text. Test the complete proposed composition against A9. Keep the simple reorder as a fallback if the owner wants the second cover back.

| Ordinary build | A9 first sentence | Order alone, top | Proposed first sentence | Proposed paragraph ends |
| -------------- | ----------------: | ---------------: | ----------------------: | ----------------------: |
| 390 × 844      |           920–941 |              577 |                 542–563 |                     615 |
| 320 × 690      |           800–821 |              489 |                 454–475 |                     528 |
| 768 × 1024     |           616–637 |              616 |                 612–633 |                     686 |
| 1280 × 720     |           660–681 |              660 |                 661–682 |                     710 |
| 1440 × 900     |           806–829 |              806 |                 805–828 |                     859 |
| 1512 × 777     |           724–747 |              724 |                 721–744 |                     775 |

The numbers are rounded CSS pixels from the viewport top at scroll zero after fonts settled. The heading at 390 × 844 was already around y=421. The gap was created by the order of the content below it. A separate experiment folded the calligraphy behind a control. The large right column felt empty and the paragraph ended at y=804 on the 777px-tall desktop. Keep the marks visible. Measure the first sentence itself with a text range. The coordinates describe the experiment. Do not turn them into exact assertions.

### Reproduce the reference on this machine

Before editing, serve the unchanged ordinary A9 build locally. From the repository root use two terminals. Replace 3196 with a free port in both if necessary.

```sh
# Terminal 1, POSIX
unset NEXT_PUBLIC_INK_QA
npm run build
npm start -- --hostname 127.0.0.1 -p 3196
```

```sh
# Terminal 2
npm run check:public -- --base http://127.0.0.1:3196/
node docs/replay-about.mjs 3196
```

On PowerShell use `Remove-Item Env:NEXT_PUBLIC_INK_QA -ErrorAction SilentlyContinue` to unset the flag. [The optional replay](replay-about.mjs) modifies only its own temporary browser pages. It creates a fresh directory under the operating system's temporary folder and prints its path. Start with `390-a9.jpg`, `390-order.jpg`, `390-proposed.jpg`, `390-reading.jpg`, `390-xing.jpg` and `1512-proposed.jpg`. The other widths and `measurements.json` are there too. These are layout studies. Test the real React change independently on a fresh page. Avoid shipping the injected CSS, fixed waits or test selectors as production logic.

If browser installation is unavailable, use the table and instructions to proceed. Record any missing verification. Preserve the baseline screenshots before editing. Stop your own server before reusing a build directory. Do not overwrite someone else's build or preview.

### Implement one change to the reading experience

1. In [AboutPage.tsx](../src/features/about/AboutPage.tsx) render the About label, name and Jack, then the paragraph with `outside.line` and `outside.game`, then `Signature`. Change the DOM and keyboard reading order. Remove `ChosenArtwork` from About. Leave Home's eight covers, note link, close action, zoom detail and studio credits intact. Check `LaunchCover.tsx` (removed in that round, with its last use), [the About content](../content/pages/about.ts), CSS, review notes and every reference. Clean up only items that truly lost their last use. Preserve unrelated work.
2. In [about.module.css](../src/features/about/about.module.css) retain the page heading, existing landscape height and two-column balance. The study uses approximately 46% / 45%, with the person at left. At right cap the illustration near 25rem, marks near 70px and meanings at least 14px. Keep independent touch targets and visible focus. At 42rem or narrower use one column, roughly 18px from the name to the story, then roughly 28px to one thin divider above the inscription. Start around 58px for the marks. Allow wrapping before shrinking body text. Preserve native radio behavior, original paths, spoken location, Back, printing and no-script reading.
3. Preserve public wording and the current review switch. The possible closing invitation “If you play one too, come find me.” is from the earlier Home collection in `c896938:content/pages/home.ts`. Keep it as a separate, optional private copy trial. No cross-page invitation link or invented anecdote. Do the layout without waiting for new copy.
4. In [reading-controls.spec.ts](../tests/e2e/reading-controls.spec.ts) replace the test dedicated to About's `#launch-artwork` with an order and visibility assertion, a check that About requests no large game art, and coverage of opening the same cover with credit and closing it on Home. Retain the existing radio, diagram, selection and Back tests. Review the band, smoke, a11y and unit rules and [check-public.ts](../tools/check-public.ts). Only change assertions that measure the retired design. Preserve privacy, link, content, accessibility and performance checks.
5. **Pass condition** — On the ordinary build at the six sizes above, the full first sentence about reading is visible before scrolling with default font settings and fonts ready. On narrow screens the reader reaches life before the marks. Desktop keeps its space and a visible first sentence. At 200% zoom and with larger text, scrolling is fine. No clipping, obscured actions or horizontal overflow. Try reduced motion, Pause, keyboard selection with Tab and arrows, and choosing xíng → Work → browser Back. Distinguish browser emulation from a physical device.

### Stop and show the result

Supply the unchanged reference and **one** recommended candidate in the same content mode and viewport. For a remote session without a direct preview, use the host's existing private preview or a private comparison artifact accessible to the owner. A loopback URL on another machine is unusable to him by itself. Never expose a review server to the public. If no private preview channel exists, report that limitation and provide the exact local reproduction command with the saved comparison.

Ask Qijin to open About on a phone, then on a laptop. Did he learn about the person earlier? Is the inscription now a welcome discovery, or does it still dominate? State the trade-off, what passed and what remains untested. End the round there. If the proposed layout loses character, keep just the reorder or revert this round's work only. Do not generate a second visual theme.

## Later rounds

Each explicit continuation unlocks the next useful round. Address feedback first. Move independent checks forward when personal material is unavailable.

### 2 · Home, About and Contact

Keep the Home opening and folded collection. Check that About adds a new personal detail after Home. Prepare a single private review sheet with one recommendation per page, its source, ordinary fallback and approval state. Use [personal.ts](../content/personal.ts), [Home](../content/pages/home.ts), [About](../content/pages/about.ts) and [Contact](../content/pages/contact.ts). Home can hold a real choice, About a lasting habit and Contact a natural opening to a conversation. Prefer the author's prior language. If needed, ask once for one scene in a book he returns to or one remembered moment on the court. Let the factual version stand until he answers. No new component is required.

### 3 · Journal

Exercise zero entries, one, two on the same day, a month change and a year without an update in [journal.ts](../content/journal.ts), [WritingIndex.tsx](../src/features/writing/WritingIndex.tsx) and [the grouping logic](../src/features/writing/journal.ts). One approved sentence with a real date is enough. Confirm wording, date and art separately. Then check anchors, RSS, notes.json, search and the ordinary build. The four examples and dates are fixtures. Preserve the honest empty page if no item is ready. Never manufacture activity. Treat [the basketball illustration](../public/images/desk/half-second.svg) as a separate release decision. A file in public can be fetched directly even when the post is a draft. Obtain publication approval or isolate the file in a release copy before deployment.

### 4 · Work, Résumé and Contact

Ask a reader to explain a project and locate the current role and contact information. Match [the dated selection](../content/projects/selection.ts), [WorkIndex](../src/features/work/WorkIndex.tsx) and [ProjectFigure](../src/features/projects/ProjectFigure.tsx). In the 2 December 2026 snapshot, 12 of 59 briefbench tips were measured. Three showed gain, five were mixed, four showed no gain and 47 were unmeasured. If both technical readers confuse these groups, move the existing denominator next to the question and retest before changing the drawing. Preserve supporting detail. Do not infer current progress, client data or missing results. Walk the résumé, print, timeline, contact actions and manual selection after denied clipboard access.

### 5 · Whole-site acceptance

Review all six pages, article deep links, direct reloads, Back, print, reduced motion, desktop, phone and keyboard. Follow the build checks below. Update design and authoring notes only where a decision was actually made. Report separately what can be reviewed, what real readers have verified and what is ready for a release decision. A release always requires separate authorization.

## Verification by round

- **Ordinary first.** Repeat the ordinary build and `check:public` command above for the real candidate. Keep the QA and ordinary build directories separate, or stop the process before switching modes. Avoid mixing a previous build with a new server. Using `NEXT_DIST_DIR` may change tsconfig.json. Preserve existing edits.
- **Review second.** `npm run preview` starts a local review on 3106. For QA tests use a separate build with `NEXT_PUBLIC_INK_QA=1` and serve it on 127.0.0.1:3100. Use `export NEXT_PUBLIC_INK_QA=1` on POSIX or `$env:NEXT_PUBLIC_INK_QA='1'` on PowerShell before building and serving. Run `npm run check:public -- --qa`. Confirm the port serves this QA version. Use a different free port and matching test settings if necessary.
- **Round 1.** Run `npm run typecheck`, `npm run lint`, then targeted Playwright tests against QA. A useful initial set is `npm run test:e2e -- tests/e2e/reading-controls.spec.ts tests/e2e/band.spec.ts tests/e2e/a11y.spec.ts`. Verify the new tests actually ran. See [Playwright configuration](../playwright.config.ts) for `CHROME_PATH` when the default desktop Chrome is unavailable. The optional replay uses Playwright Chromium directly.
- **Acceptance.** Follow [CI](../.github/workflows/ci.yml) including `npm run ci`, the QA build, `npm run build:pdf -- --check`, `npm run check:compliance`, `npm run check:public -- --qa`, `npm run check:links`, `npm run build:og -- --check` and `npm run test:e2e`. Run `npm run build:ask -- --check` if the search content changes. Follow with an independent ordinary build and `check:public`. A link format check cannot verify the remote destination.
- **Performance.** Run `npm run check:budgets` without `--write` on the QA build, using a quiet machine, a full browser and a real GPU. Follow the project thresholds in AGENTS. Check a physical phone, Safari, touch and actual deployed behavior separately when available. Report lab results separately from field measurements. No inference from missing data.
- Keep one comparable baseline, one candidate and a private record per round. Include the files, rationale, preview, dimensions, before and after, failed and skipped checks, decisions and next target. Keep the better version. On a tie retain the original. Close a direction after two attempts without a clear gain. Stop only temporary services started for this work, leaving the requested review available when possible.

## What 90 means for this site

This is a proposed acceptance rubric. Each row is worth 10 points on a pass or zero on a demonstrated miss. Keep missing evidence pending. Only state a score when all ten have been assessed. Require nine passes including **1, 2, 4, 5, 8, 9 and 10**. A clear aesthetic regression, unauthorized material on the site, a privacy problem or a broken core action blocks acceptance at any score. A score never grants permission to deploy.

| #   | Evidence required                                                                                                                                                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | On the same device, Qijin finds the opening at least as good as A9 and identifies a clear improvement to one whole page. At least 3 of 5 first-time visitors find the opening distinctive and well made and can point to a reason. |
| 2   | At least 4 of 5 recognize a personal site and recall a specific true detail about Qijin's life after seeing the ordinary build. The picture, surname or employer alone is insufficient.                                            |
| 3   | At least 3 can suggest a natural conversation based on a specific detail, without receiving hints about the topic.                                                                                                                 |
| 4   | At least 4 of 5 can locate one project, the current role and a contact method from varied main-page starting points without navigation hints.                                                                                      |
| 5   | Both technical readers can describe a project's purpose and a limit of its evidence in their own words.                                                                                                                            |
| 6   | At least 3 independently explore an optional detail and can say what additional information the action revealed.                                                                                                                   |
| 7   | Journal has at least one approved, accurately dated item that will remain honest through a long gap. With no approved entry, keep it empty and mark this criterion unmet.                                                          |
| 8   | Ordinary and review content are separate. Claims, dates, public assets, professional boundaries, privacy, résumé and domain gates have been checked.                                                                               |
| 9   | Core paths work on desktop and phone, by keyboard and with reduced motion. No obstruction, accidental page changes, lost focus or lost Back state. Both automated checks and interaction evidence are present.                     |
| 10  | Project performance budgets pass. A real phone handles reading, travel and opening and closing the shelf smoothly. Mark unknown production field data separately.                                                                  |

### Reader session

Arrange five first visits when the owner can provide readers, ideally three general and two technical across phones and computers. Show the ordinary candidate first. Keep version labels and expected answers hidden. Preserve neutral prompts. Do not contact anyone on the owner's behalf or simulate participants.

1. Show the opening for about five seconds and hide it. Ask what they saw and what kind of place they think it is. Record their words before asking what made it feel finished or unfinished.
2. Restore the page for about 45 seconds. Invite them to explore something that interests them. Ask what they discovered.
3. Hide it. What do they remember about this person? What might they talk to him about?
4. Change the starting page. Where would they show someone a thing he made? What can they conclude and what remains unknown? Ask the technical readers to explain the first project figure.
5. Ask them to find his current role and a way to reach him. No need to send, download or copy anything.

Only then compare the two About layouts without version labels. Record anonymous participant number, device, version order, exact words, obstacles and task completion privately. Use fresh readers for a retest. Treat the small sample as a way to find problems. Report a fixed sequence as an ordered comparison. Reopen a design question when two people hit the same obstacle independently. Act immediately on hard rules, privacy, a broken core action or the owner's explicit rejection. Translate vague feedback into a page, a moment and a task before proposing a change.

## Research behind the choices

- [The Met on Chinese handscrolls](https://www.metmuseum.org/essays/chinese-handscrolls) informed the choice to let readers control pace and linger within one landscape. [Google's first-impressions research](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/) motivated keeping a distinctive opening with familiar navigation.
- [Dow et al. on parallel prototypes](https://hci.stanford.edu/publications/2010/parallel-prototyping/ParallelPrototyping2010-final.pdf) informed the side-by-side layout study. [Google's HEART paper](https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/) informed the choice to define outcomes before counting signals. The scoring rules here are specific to this project.
- Look at [Derek Sivers](https://sive.rs/) for direct address, [Craig Mod](https://craigmod.com/) for keeping a coherent personal archive, [Maggie Appleton](https://maggieappleton.com/) for illustrated explanations, [Bruno Simon](https://bruno-simon.com/) for a memorable spatial experience and [Bartosz Ciechanowski](https://ciechanow.ski/bicycle/) for an action that explains something. Borrow the purpose of a detail. Keep this site's own painting and simple access to text.
- Use [GOV.UK's moderated testing guide](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing) for neutral tasks, W3C guidance for [drag alternatives](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) and [motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), and [web.dev on lab and field evidence](https://web.dev/articles/lab-and-field-data-differences) for interpreting performance.
