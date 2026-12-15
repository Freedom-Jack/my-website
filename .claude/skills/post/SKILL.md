---
name: post
description: Draft or revise a short personal Journal entry or a technical essay on Work. Prepare a local LinkedIn export of an essay only when Jack requests it.
---

# /post

Read `AGENTS.md`, `docs/DESIGN.md` and `CONTENT.md` first. Check `git status` before editing shared files.
Use only Jack’s own words and verified facts. Keep cross-page navigation in the header.

Keep each new draft local with `draft: true` and record it in `NEW-WORDS.md`. Show Jack the exact words,
date and any artwork, alt text and captions in `npm run preview` at `http://127.0.0.1:3106/`.
Follow “Approval and publication” in `CONTENT.md` for each piece. Approval of wording grants no permission
to commit, push, open a pull request or publish. Every push exposes source files. Never push to `master`.

## Personal Journal

One sentence in English is enough. Follow “Short personal entries” in `CONTENT.md`. Add a stable id,
date, plain-text paragraphs and the draft flag in `content/journal.ts`. Keep sample dates for layout review
only. Use local raster images for uploads. Only the built-in drawing `/images/desk/half-second.svg` may use SVG.
Review the entry at `/writing/#entry-<id>` and run the local checks in `CONTENT.md`. Stop here for Journal
entries. Skip commit gathering, MDX, `tools/post.ts` and LinkedIn.

## Work essays

Write technical pieces in `content/writing/`. The files in `content/work/` are archived cases.

### 1. Gather

For an essay based on Jack’s own words, skip to step 3. For one based on his commits, gather the relevant changes.

```bash
node tools/post.ts commits                     # up to seven days, since the latest published essay
node tools/post.ts commits --since 2026-11-20 --repos briefbench
```

Read the relevant `git show <hash>` output, README and changed docs in the named clone. Exclude private
repositories Jack did not name, employer or client work even in his own repositories, career materials,
secrets, internal names and personal details. Ask if unsure.

### 2. Find the one idea

Find one decision, result, surprise or mistake a peer could learn from. Offer Jack two or three angles in
one line each and recommend one. If he said “just write it”, pick one and continue.

### 3. Write it in his voice

- Let the subject set the length. For a short piece, aim for up to five paragraphs and about 80 to 200 words.
- Write in the first person with plain words and short sentences. Include a concrete detail and close on the point.
- Skip hype, emoji, hashtags, question bait and stock openings.
- Verify every fact against his words, commits, code or docs. Never round up or invent a number.
- Aim for a title under 60 characters and a one-sentence description up to 160 characters.
- Match his approved writing in `content/writing/`.

### 4. Choose a figure if useful

Check rights, metadata and privacy before adding images. Files under `public/` are accessible even for drafts.

- Take a screenshot of this site with Playwright or ask Jack for one from another app.
  Run `node tools/post.ts figure shot.png <slug> --name <name>.webp`.
- For a chart, adapt a copy of `.claude/skills/post/example-figure.html` outside the repo and run
  `node tools/post.ts figure drawing.html <slug> --name <name>.webp --size 1200x660`.
- For a count, add a `tally` in the front matter and place `<Tally />` in the body. Include `big`, `alt`
  and up to four `{ n, label }` groups in `marks`. Check the total against the text.

Keep each figure readable on a phone. Use ink and azurite and reserve red for the seal. For a picture,
use a source at least 860 px wide. The tool caps the output at 2400 px. Add the resulting `file` and
a sentence of `alt` text under `figure`.

### 5. Write the draft

Use a stable kebab-case slug for `content/writing/<slug>.mdx`. Include `draft: true` in the front matter.
Omitting it makes the essay eligible for public builds. Replace the sample words and date.

```yaml
---
draft: true
title: 'Example essay for review'
published: '2026-12-12'
description: 'A short description for the feed and link preview.'
---
```

Choose optional `kind` and `topic` values from `content/pages/writing.ts`. For a sourced essay, check
`from.repo` and up to four `from.commits` against `git show -s --format="%H %ad %s" --date=short <hash>`
and `git show --shortstat --format= <hash>`. Record `sha`, `date`, `subject`, `files`, `added` and `removed`
as in Git. See `src/features/writing/notes.ts` for the full schema. Write the body in Markdown and link
external sources over HTTPS where needed.

### 6. Check it and show him

```bash
node tools/post.ts check <slug>
npx vitest run tests/unit/content.test.ts
```

Show the draft at `/writing/<slug>/` in the local preview. Even a review build excludes essay drafts from
the Work reader, RSS and public index. Keep the approved date. For revisions, retain the original address
and publication date and add `modified` and `modifiedNote`. Repeat the checks in `CONTENT.md` after edits.

### Optional LinkedIn export

Only on request, add one to four custom middle slides under `slides` or use the essay’s paragraphs.
Run `node tools/post.ts linkedin <slug> --out <folder-outside-the-repo>` to prepare the
text, first comment, PNGs and PDF locally. Chrome draws the slides. The export may overwrite the clipboard.
Show Jack the results. He posts to LinkedIn himself. If he asks to link the discussion, use the address
he provides for `linkedin` in the essay’s front matter.
