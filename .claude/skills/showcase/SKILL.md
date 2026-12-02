---
name: showcase
description: Give one of Jack's projects its showcase (the `.showcase/` folder its repository carries so his site's Projects page can show it), or bring one up to date: its line, its state, its picture. Use when Jack asks to add a project to his site, to show or update a project on the Projects page, to redraw or re-film a project's picture, or to refresh the site's copy of the showcases.
---

# /showcase: one project, in the one format, onto the Projects page

Which projects the page shows is Jack's choice on GitHub: the repositories pinned on his profile, in his order (at
most six). How a project is shown is its own: its repository carries a `.showcase/` folder, `project.json` (every word
the page shows about it) and, if it has one, its picture. The site reads that folder; nothing in the site's code names
the project. So a showcase only shows once its repository is pinned: say so if it is not, and never change his pins
yourself. The
format is [docs/SHOWCASE.md](../../../docs/SHOWCASE.md); its rules are `src/features/projects/showcase.ts`; the tool is
`tools/showcase.ts`. Read `AGENTS.md` (the hard rules) before writing a word, and `git status` before writing a file:
another session may share this folder.

Jack approves every showcase. Nothing is committed, pushed or published without his yes in this conversation, and
pushing to a public repository publishes.

## 1. Which project, and whether it may be shown

- Only his own public repositories. Never a private one, never his employer's or a client's work, never one in the
  `never` list of `src/features/projects/showcase.ts` (his application materials, whose history holds a phone number;
  this site's own source until the launch gate is cleared). If he asks for one of those, say why not and stop.
- An existing showcase: read it first (`gh api repos/Freedom-Jack/<repo>/contents/.showcase/project.json`), and change
  only what has changed.

## 2. Read the project

Its README, its docs, its recent commits (`gh api`, or its clone). Look for three things:

1. What it is, in one line he would say himself. The README's first sentence is usually it.
2. Where it stands: `idea`, `prototype`, `building`, `in-use`, `resting` or `finished`. Take the README's own word
   ("early build", "prototype", a release tag).
3. One true thing to show, that anyone can check in the repository: a count, steps done, the shape of how it works.
   If the project has a face (a game, a page, a tool that draws), the thing itself, running.

Every fact comes from the repository. Never invent a number, and never draw a chart of made-up data.

## 3. Write `project.json`

Work in a folder outside both repositories, one folder per project: `<dir>/<repo>/.showcase/`. The fields and their
limits are in docs/SHOWCASE.md. The words are short and his: the line ends with a full stop and fits 160 characters;
the caption says what the picture means, with its numbers; the alt text says what the picture shows.

## 4. Make the picture

One of three.

- **A drawing** (`figure.svg`), for a project with nothing to film. Add a function for it to
  `tools/showcase/figures.mjs`, made of the house hand's marks (`tools/showcase/hand.mjs`: a fine line, a brush stroke,
  a full, open, half or faint mark, a small leaf of paper, a soft wash). Its numbers stand at the top of the function
  with where they come from. No words in it. It draws itself in once and rests.
  `node tools/showcase/figures.mjs --out <dir> <repo>`
- **A film** (`loop.webm`, `loop.mp4`, `still.jpg`), for a project with a face. `tools/showcase/film.mjs` films
  ink-arcade and is the pattern: open the thing in Chrome, record what moves for about 8 seconds, save the first frame
  as the still. Keep what matters in the middle 70% of the width. Never a GIF.
- **None.** The project is a row in the list.

Look at the picture before showing it: small, pale, fine, a lot of paper left empty, and like the others. If it does
not read as the same hand, draw it again.

## 5. Check it

```bash
node tools/showcase.ts check <dir>/<repo>
```

An error means the site would leave the project out. A note (a colour outside the palette, a shape other than 16:9)
is worth fixing unless there is a reason.

## 6. Show Jack

The picture, the words, and where each number comes from. Until he says the rule has changed, also list the new words
in `NEW-WORDS.md`. Wait for his yes.

## 7. On his yes

1. Put the folder in the project's repository, the way he says (a pull request by default; never straight to a default
   branch without his word).
2. Refresh the site's copy: `node tools/showcase.ts snapshot` once the folder is on GitHub (or
   `node tools/showcase.ts snapshot --from <dir>` before that), then `npm test`.
3. Show him the page on a preview before anything is committed here.
4. Offer the project's README its own picture: `<img src=".showcase/figure.svg" alt="…" width="720" />` (a film's
   still, for a project with a film: a README cannot play a film stored in the repository).
