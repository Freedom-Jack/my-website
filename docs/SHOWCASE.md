# Project showcases on Work

## The current edition

Work publishes a dated selection from `content/projects/snapshot.json` and `public/showcase/`.
The presentation in `content/projects/selection.ts` supplies the order, introductions, figure labels and captions.
They apply only when the snapshot date, repository list and all four revisions match. If any differ, the page
uses the source wording, omits the annotations and excludes the selection from Questions. Keep `showcaseLive` disabled for this
edition. See [CONTENT.md](../CONTENT.md) for how to refresh the selection and its local search index.

The edition of December 2, 2026 draws on project records close to each entry’s source date. A snapshot date
identifies the edition. It carries no promise of current status or of the final result at the end of that day.

- [Northstar’s status table](https://github.com/Freedom-Jack/northstar-agent-memory/blob/578524e59715d3efaccd7a48f56e4fa98ee0aeb5/README.md#L32-L53)
  separates chat capture from the later goal of recalling a decision. The opening question illustrates that goal.
- [Stock Insight’s monitor guide](https://github.com/Freedom-Jack/ai-stock-insight/blob/e429a9d9615db187aae471ac3052c165e8e1c55e/docs/stockwatch-operations.md#L91-L103)
  gives the check intervals. A search for a related filing may find nothing.
- [briefbench’s table of observations](https://github.com/Freedom-Jack/briefbench/blob/c534f808d0fc37ee418ee8cf1bb5ac7aa723cf14/bench/campaign.md#L3-L9)
  records how many effects could be measured on those tasks.
- [Logic Foundry’s synthetic example](https://github.com/Freedom-Jack/logic-foundry/blob/6b6f0f211191cf3f23c63cd54fd08feef4dd9865/examples/synthetic/README.md#L3-L25)
  describes the training records and test cases. The [evaluation](https://github.com/Freedom-Jack/logic-foundry/blob/6b6f0f211191cf3f23c63cd54fd08feef4dd9865/README.md#L36-L42)
  reports the results for cases with a reference decision.

## The optional live source

The version 1 format lets a repository supply a `.showcase/` folder. If enabled, the live source reads the
public repositories pinned on Qijin’s GitHub profile, up to six in profile order.

- A pinned project with the folder shows its own words, where it stands, and its picture. Change the folder: the
  page follows.
- A pinned project without the folder is shown plainly: its name, and its GitHub description as its line where that
  is a sentence the site may show (a placeholder is not).
- A folder in a repository that is not pinned shows nothing.
- Three repositories are never shown, pinned or not, whatever they carry (`never` in `src/features/projects/showcase.ts`):
  `career-kit` and its old name `job-application` (his application materials: the repository's public history holds
  the old résumé's phone number), and `my-website` (this site's own source, until the launch gate in
  [AGENTS.md](../AGENTS.md) is cleared).
- Client work can never come this way. It stays in `content/work/`.

## The folder

```text
.showcase/
  project.json   the words and the state                      required
  figure.svg     a drawing that draws itself in once          optional
  still.jpg      or a still picture, and with it
  loop.webm        a short silent film of the thing itself    optional
  loop.mp4         the same film, for browsers without WebM   optional
```

No folders inside it. At most 4 MB in all.

## project.json

```json
{
  "showcase": 1,
  "title": "Northstar",
  "line": "A personal memory and focus layer for the AI you already use.",
  "state": "building",
  "figure": {
    "file": "figure.svg",
    "alt": "The Northern Dipper pointing to the North Star, drawn as an ink star chart: three of its eight stars are inked.",
    "caption": "Eight stars for eight build steps: 3 done, the fourth next."
  }
}
```

| Field            | Needed        | What it is                                         | Rule                                                             |
| ---------------- | ------------- | -------------------------------------------------- | ---------------------------------------------------------------- |
| `showcase`       | yes           | The format's version                               | `1`                                                              |
| `title`          | yes           | The project's name as the page shows it            | At most 40 characters                                            |
| `line`           | yes           | What it is, in one line                            | At most 160 characters; ends with a full stop                    |
| `state`          | yes           | Where it stands                                    | `idea`, `prototype`, `building`, `in-use`, `resting`, `finished` |
| `since`          | no            | The year it began                                  | Left out: the year the repository was created                    |
| `figure.file`    | with a figure | The picture: a drawing, or a film's still          | `.svg`, or `.jpg` `.png` `.webp`                                 |
| `figure.film`    | no            | One or two films of it                             | `.webm`, and `.mp4` beside it                                    |
| `figure.alt`     | with a figure | What the picture shows, for someone who cannot see | At most 200 characters; ends with a full stop                    |
| `figure.caption` | no            | What the picture means: the numbers in it          | At most 160 characters; ends with a full stop                    |
| `links.try`      | no            | Somewhere to try it                                | An `https` address                                               |
| `links.read`     | no            | Something written about it                         | An `https` address                                               |

Any other field is an error. The page shows `state` as: An idea, Prototype, Building, In use, Resting, Finished.

**This file supplies the words for live entries.** The site takes nothing from the README, the commit
messages or the repository's description. So the words are short, they are his, and the site can check each one.

## The picture

A project has one of three.

**No picture.** The project is a row in the list. Opened, its line stands on the sheet where a picture would.

**A drawing** (`figure.svg`). For a project with nothing to film: its idea, or its numbers, drawn in ink.

- 16:9 (a `viewBox` of `0 0 960 540`). Between 1:1 and 21:9 is accepted. At most 150 KB.
- A picture and nothing else: no script, no `foreignObject`, no embedded picture, no link, no reference outside the
  file, no filter.
- No words in it. The caption and the alt text live in `project.json`, where they are checked.
- It may move, once. Nothing repeats for ever. Its last frame is the finished drawing, so with motion off it is whole.
- It carries its own paper (a full rectangle of `#f4f2ec`), so it also reads on GitHub's dark theme.
- The house hand, below.

**A film** (`loop.webm`, with `still.jpg` as `figure.file`). For a project with a face: the thing itself, running.

- About 6 to 10 seconds, silent, at most 1.5 MB a file. WebM (VP9) is the one that counts; an MP4 (H.264) beside it
  covers browsers without WebM.
- Its still is at least 1200 px wide, at most 300 KB, between 1:1 and 21:9.
- A narrow sheet cuts a film's sides: keep what matters in the middle 70% of the width.
- No GIF, ever: several times the weight, 256 colours, and it cannot be paused.

### The house hand

Pictures from several repositories have to read as one hand, or the page is a wall of mismatched covers.

- Ink on paper: `#0c151c`, `#2b3941`, `#4b5b64`, `#8a9aa3` on `#f4f2ec`. A little azurite (`#2e79b0`) or indigo
  (`#244a63`) where one thing matters. Jade (`#1c7d82`) only for what is live. No cinnabar: that is the seal's.
- A few kinds of mark, used the same way everywhere: a fine line, a brush stroke, a full mark (done, agreed), an open
  mark (not yet, abstained), a half mark (mixed), a faint mark (not looked at yet), a small leaf of paper, a soft wash.
- Small, pale, fine, with a lot of paper left empty. Nothing lettered.
- A picture says something true about the project that can be checked in its repository: a count, a step, a shape of
  how it works. Never a made-up chart.

The hand is code: `tools/showcase/hand.mjs` draws the marks, and `tools/showcase/figures.mjs` draws each project's
picture from its numbers (they stand at the top of its function, with where they come from).

| Project       | Picture                                                                                              |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| briefbench    | A counting board: one mark for each of its 59 posted tips, by its result                             |
| Northstar     | The Northern Dipper and the North Star as an ink star chart: eight stars, eight build steps, 3 inked |
| Stock Insight | A watch line with its five-minute and hourly ticks; where it shakes, a case opens with its sources   |
| Logic Foundry | Fifty records drawn out into eight rules, then what the rules decide: 10 agree, 8 abstain            |

## What the site adds

- Work pairs each entry with its illustration and caption. The image stays whole at the width available to it.
  The site lifts the drawing kit’s solid background so that the strokes sit on the page.
- The drawing or film starts only on request. Reduced motion and the site’s pause control keep the still in place.
- Public repository facts can supply a link, language and creation year. Interactive controls copy an address or
  replay a drawing in place.

## What the site checks on arrival

One set of rules, `src/features/projects/showcase.ts` (`checkFolder`), run by the site on what it reads, by the tool on
a folder on disk, and by the unit tests on the committed copy.

- The file is JSON, has only the fields above, and each is within its rule.
- Every word passes the site's hard rules: no Chinese, Japanese or Korean text, no phone number, no street address,
  no PMP, no email address but the public one, no web address inside the words.
- Each picture is the kind it says, within its size and shape, and a drawing keeps to the list above.
- Colours outside the house palette and a shape other than 16:9 are notes, not errors.

A project that fails is left out and the others stand; the build log says why. It comes back when it is fixed.

## How the site reads it

- **On the server, never in the visitor's browser** (`src/features/projects/source.ts`). The colophon says nothing is
  fetched from a third party, and the speed bar needs the page to be plain HTML.
- **From GitHub**, where `showcaseLive` is true, a `GITHUB_TOKEN` is set (read-only, public repositories) and the build
  is not a QA build: one GraphQL request for his pinned repositories, each with its facts and its folder
  (`src/features/projects/github.ts`), at most once an hour.
- **Pictures from the site's own address**: `/showcase/<repo>/<id>/<file>` (`src/app/showcase`), where `<id>` is the
  file's own id in its repository. So an address names what a file is, not what it is called, and is kept for good.
  The route checks again what it serves. An SVG is only ever shown as an image, never placed in the page, and is
  served sandboxed.
- **From the committed copy** everywhere else, and whenever GitHub cannot be reached: `content/projects/snapshot.json`
  and `public/showcase/<repo>/<hash>/`. The page always builds, and the tests and `check:budgets` see the same page
  every run.
- The browser can lazy-load the stills. The interactive version of a drawing or film waits for a request.

## The tool

```bash
node tools/showcase.ts check <folder> [...]     # a repository, or its .showcase folder: what a project runs first
node tools/showcase.ts snapshot                 # the committed copy, from GitHub, as the site reads it: his pins
node tools/showcase.ts snapshot --from <dir> --only a,b,c   # from folders on disk, in that order (not on GitHub yet)
node tools/showcase/figures.mjs --out <dir>     # draw the drawings again, from their numbers
```

The `/showcase` skill ([.claude/skills/showcase](../.claude/skills/showcase/SKILL.md)) is the whole job for one
project: read it, write its file, make its picture, check it, show Jack, and on his yes put the folder in its
repository and refresh the copy.

## In the project's own README

The same picture can head the README, so GitHub and the site match:

```html
<img src=".showcase/figure.svg" alt="What the picture shows." width="720" />
```

A README cannot play a film stored in the repository, so a project with a film shows its still there.

## Before enabling the live source

Verify the public pins and the presence of the folders in the intended revisions. Publishing a folder or changing
a pin needs explicit approval. Check the wording, the exclusions in `src/features/projects/showcase.ts`,
the permission on any read-only token and the fallback if GitHub is unavailable. Questions is disabled for live
entries because its passages come from the local snapshot. Review the [privacy rules](../AGENTS.md) before release.
