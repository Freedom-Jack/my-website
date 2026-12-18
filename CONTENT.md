# Editing Qijin’s site

Use Node 24 and `npm run dev` while editing. Run `npm run preview` for a local review copy at
`http://127.0.0.1:3106/`. Keep the review list in [NEW-WORDS.md](NEW-WORDS.md) in sync with each draft.
Only the header changes pages. Its order is Home, About, Work, Journal, Résumé and Contact.
Work, skills and employment belong on Work and Résumé. Home gives the inscription and signature room.
Keep the interests and the note beside the covers short. Let readers discover the marks in the poem on About.
The cover choice, interests and other personal drafts use the review flag in `content/personal.ts`.

| What to change                                               | Source                                                         |
| ------------------------------------------------------------ | -------------------------------------------------------------- |
| Short personal entries                                       | [content/journal.ts](content/journal.ts)                       |
| The note beside Qijin’s name and the review switch           | [content/personal.ts](content/personal.ts)                     |
| Individual pages, including the game collection              | [content/pages/](content/pages/)                               |
| Shared controls                                              | [content/actions.ts](content/actions.ts)                       |
| Public name, email, profiles and professional record         | [content/resume.json](content/resume.json)                     |
| Work’s selected projects, order and captions                 | [content/projects/selection.ts](content/projects/selection.ts) |
| Long-form writing on Work                                    | [content/writing/](content/writing/)                           |
| Site address, revision month, navigation and search metadata | [content/site.ts](content/site.ts)                             |

## Add a post

### Short personal entries

One sentence in English is enough for the Journal. Add an object to `journal` in
[content/journal.ts](content/journal.ts). Use a unique id of lowercase words or numbers separated by hyphens,
a calendar date, one or more plain-text paragraphs and an explicit `draft` flag. Skip titles, topics and MDX.

```ts
{
  id: 'example-entry',
  date: '2026-12-12',
  paragraphs: ['A short entry for layout review.'],
  draft: true,
},
```

Preview at `/writing/#entry-<id>`, e.g. `/writing/#entry-example-entry` for the example above.
The Journal groups entries by month, newest first.
Entries on the same day keep their file order. The id is part of the permanent address and RSS identifier.

For a picture, add `picture` with `src`, `width`, `height`, `alt` and `caption`. Supply the original pixel dimensions,
a useful text alternative and a credit or caption. Use a local WebP, PNG, JPEG or AVIF in `public/images/` or
`public/games/`. Start the URL with `/images/` or `/games/`. The only SVG allowed for an entry is the site’s own
drawing at `/images/desk/half-second.svg`. Review rights, metadata and personal details before adding any file
to `public/`. A picture that only drafts use stays out of the public build. Its address answers 404 until an entry
that uses it is published (`src/lib/draft-pictures.ts`, checked by `check:public`). Give a draft its own file,
since a picture another page shows would be withheld there too. The file remains readable in the repository.

### Longer writing on Work

Write a technical essay in `content/writing/<slug>.mdx`. Pick a stable lowercase slug with hyphens and avoid
the reserved name `page`. Preview the draft at its permanent address, `/writing/<slug>/`. Only published essays
open in place on Work, even in a review build. The Journal page shows personal entries only.

Use clear second-level headings (`##`) for the essay’s sections. The wide reader uses them for its margin
index. Questions can open a matching published title or section directly in the same page, even when the
optional model is unavailable. Changing an essay does not require rebuilding the project search index.

Start the front matter with **`draft: true`**. Omitting this field includes the essay in public builds.
Add `title`, a one-sentence `description` and `published` (a quoted `YYYY-MM-DD` date). Optional `kind` and
`topic` values come from [content/pages/writing.ts](content/pages/writing.ts). See
[the schema](src/features/writing/notes.ts) for figures, commits, tallies and slides. For a revision, preserve
the slug and original date and add `modified` and `modifiedNote`.

These helpers work with essays only. See [the post skill](.claude/skills/post/SKILL.md) for examples.

- `node tools/post.ts commits` lists recent changes for source research.
- `node tools/post.ts figure <source> <slug> --name <name>.webp` prepares a figure in `public/writing/<slug>/`.
- `node tools/post.ts check <slug>` checks the MDX and its files. Its length advice applies to short pieces.
- Only on request, `node tools/post.ts linkedin <slug>` prepares local text and slides and may replace the clipboard.
  Qijin posts to LinkedIn himself.

### Approval and publication

Keep each new piece local with `draft: true`. Sample entries and dates are for layout review. Show Qijin the
exact words, date and any picture, caption and alt text. When he approves that version for the public build,
set only its flag to `false` and update the review list. Keep approved dates. Dates do not schedule publication.
The feed at `/writing/feed.xml` and the index at `/writing/notes.json` include only published entries and essays,
even in a review build.

Get explicit permission for commits, pushes, pull requests and publication. Every push exposes the source,
including draft files and the review list, and triggers a Vercel build. Never push to `master`.

## Review personal wording

`content/personal.ts` checks for development or `NEXT_PUBLIC_INK_QA=1`. Home, About and Contact use that switch
for proposed wording, including the translation in `content/inscriptions.ts`. For a line Qijin approves, replace
its conditional with the approved value, update the review list and adjust only the corresponding pending-copy
check in `tools/check-public.ts`. Never turn on the QA switch to make a sentence public.

Home’s calligraphy and seal are drawings. Have Qijin approve any new line, its pronunciation and translation before
changing the artwork. Keep game names as the publisher drew them. The art sources and cropping process are recorded
in `tools/build-games.ts`. Update the collection month when the list changes. If the crop or image changes,
check its opening detail in [ArtworkDetail](src/features/home/ArtworkDetail.tsx). Its coordinates are
percentages of the uncropped 16:9 cover. The title on the Wuthering Waves cover should still be legible there.

## Refresh Work

The four illustrated projects use [the local snapshot](content/projects/snapshot.json) and `public/showcase/`.
See [SHOWCASE.md](docs/SHOWCASE.md) for the format, exclusions and commands. The snapshot command replaces both
the snapshot and its pictures. Even `--from` uses the GitHub CLI to read public repository details and pins.
If a project fails validation, the command can still write a partial snapshot and replace the pictures.
Check both paths for changes even after a failed run. Leave `site.showcaseLive` off for this curated version.

After a refresh, check each figure, status and number against the repository’s `.showcase/` source. In
`selection.ts`, match `date` to the snapshot’s `read` and each project’s `at` to its media hash. The order,
descriptions and captions apply only when the date, repository set and hashes match. Review the wording even
for a text-only change on the same day, since the media hashes will stay the same.

When one result quotes a complete project caption, Questions includes its interactive drawing. The source
anchor and caption must both match the illustrated edition. After a change, check the original figure and
the question that quotes it. General project descriptions and résumé results stay text-only.

The old MDX files in `content/work/` are unverified archive material. Their original direct URLs preserve the
archive warning. The draft bodies, supporting figures and `/craft/` data are available only for local review.
Leave them out of the selected projects, public indexes and local search.

Where a component uses `Inline`, `**90%**` emphasizes a figure, `{Azure OpenAI}` keeps words together and
`{{years}}` or `{{years+}}` gives career length. Use HTTPS for external sources, `mailto:` for the public address
and fragments for sections of the same document. Keep cross-page links out of the body, including absolute
links back to the site. Legacy cross-page references render as text.

## Update the résumé

Copy the approved text from `resume_ats.tex` into `content/resume.json` in the original order. Retain the summary,
roles, highlights, skills, education and certificates. Follow the [privacy rules](AGENTS.md) for all formats.
The file drives the web résumé, its print layout, `/resume.json` and professional structured data. The terraces
come from the same dates and achievements.

The “View PDF” control uses the approved document URL in `content/pages/resume.ts`. The site’s `/resume.pdf`
address redirects there temporarily. `public/resume.pdf` is a separate fallback printed from the local page.

## Rebuild affected assets

Journal entries and essays need no search rebuild. Essay cards at `/writing/<slug>/og.png` come from the MDX.
For other changes, use only the commands that apply.

**Without a site server**

- After changing `public/inscriptions/home.svg`, run `npm run build:desk` with Chromium. Review About’s
  `public/images/desk/detail.webp` and `tools/build-desk.json` together. Check them with
  `npm run build:desk -- --check`. The Journal serves its drawings directly.
- For game covers, run `node tools/build-games.ts --from <folder-of-originals>` with the publisher artwork
  outside the repo. For strips alone, use `node tools/build-games.ts --panels <slug>` with existing covers.
  Review `public/games/` and `src/features/home/game-art.json`.

**With a local QA build on port 3100** (see [README](README.md))

- After changes to the landscape engine or framing, follow [ENGINE.md](src/features/landscape/ENGINE.md)
  and run `npm run build:band`. Rebuild and restart the site to pick up the new stills before making cards.
- For changed sharing artwork or headings, run `npm run build:og -- --check`, then
  `npm run build:og -- --pages <id>` for stale cards. Use the ids in `public/og/manifest.json`.
- When selected project text, résumé passages or search questions change, run `npm run build:ask` to refresh
  `public/ask/index.json`. Keep `content/pages/ask.ts` aligned with `src/features/ask/questions.ts`.
- For résumé or print changes, run `npm run build:pdf`. The gate checks the fallback’s text, length and privacy.

## Check changes locally

1. Update `site.updated` if the revision month has changed. Run `npm run ci`.
2. On the current QA build at port 3100 run `npm run build:pdf -- --check`, `npm run build:og -- --check`,
   `npm run check:compliance`, `npm run check:links`, `npm run check:public -- --qa` and `npm run test:e2e`.
   Use `npm run check:budgets` on an otherwise quiet machine with hardware graphics.
3. Stop the server. Unset `NEXT_PUBLIC_INK_QA` **before rebuilding**, then serve the public build locally and
   run `npm run check:public` without `--qa`. Confirm only approved wording and posts appear.

Keep the repository history, document and public-link restrictions in [AGENTS.md](AGENTS.md) in force. A local
preview, a review of the words and permission to publish are separate decisions.
