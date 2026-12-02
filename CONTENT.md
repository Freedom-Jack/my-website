# Editing the site's words

Every word on the site lives in `content/`. Code never holds copy, so changing what the site says never means touching
a component. Run `npm run dev`, edit, and the page updates. Before you push, run `npm run ci`; it checks every content
file (the schemas, the hard rules, the counts below).

| To change                                                                                                 | Edit                                                    |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Name, title, email, city, profiles, jobs, education, skills, awards, certificates                         | `content/resume.json`                                   |
| A page's own words (Home, Work, Journal, Résumé, Contact, 404)                                            | `content/pages/<page>.ts`                               |
| A project (its page `/work/<slug>/` and its entry on Work)                                                | `content/work/<slug>.mdx`                               |
| A note (`/writing/<slug>/`)                                                                               | `content/writing/<slug>.mdx`                            |
| The nav, the tail's words, the site's address, search data                                                | `content/site.ts`                                       |
| The tail's measured number (written by `npm run check:budgets -- --write`, never by hand)                 | `content/measured.json`                                 |
| An open project on Projects: its line, its state, its picture (see "In the open" below)                   | its own repository's `.showcase/` folder                |
| A project's brush diagram                                                                                 | `content/work/diagrams/<name>.wide.svg` and `.tall.svg` |
| "Under the hood": its label, the three pieces' titles, the size and loading lines                         | `content/pages/work-craft.ts` (`hood`)                  |
| The three pieces' ties and cases, their long words, the eval set                                          | `content/craft/hood.ts`, `content/craft/eval.ts`        |
| "Ask the painting": the door's two words in the header                                                    | `content/pages/ask-door.ts`                             |
| "Ask the painting": the field in the header, the panel, the examples, the trace, what it says when unsure | `content/pages/ask.ts`                                  |
| A case page's shared words: "internal figure", the NDA line                                               | `content/pages/case.ts`                                 |
| Where a project's figure comes from (`public-source`, `internal`, `projected`)                            | `content/work/<slug>.mdx` (`figure.basis`)              |
| What `/llms.txt` tells AI agents                                                                          | `content/pages/llms.ts`                                 |

A page stands alone: nothing at its end links on to another page. The header's nav (`content/site.ts` `nav`) is the
way to every page.

## What stands where

Each page opens on its title, most with one line under it, in the mist at the painting's foot; the rest follows
under them.

- **Home** (`content/pages/home.ts`): his personal page, not his work's. In the painting's sky: the inscription,
  its line in English beside it (`content/inscriptions.ts`). At the painting's foot: his name with the seal and
  `first.me`; under them the sword flight
  (`flight`: its `caption`, `hint` and `hintTouch`, the buttons `start`, `land`, `again`, the `realms`, `trial`,
  `ascended`, the screen reader's `label`); then `games`: its `title` and `month`, then one leaf across the page with its
  `line`, the games played with others, each a way to Contact, and the console games played `lately`. Each game's
  `slug` names its picture, cut by `node tools/build-games.ts --from <folder>` from the publisher's own art. "Now"
  (About's own `about.paragraphs[2]`, then `now.lines`, each on a leaf, under `now.month`) is off while `now.lines`
  is empty; Building and Exploring wait in `now.held`. There is no Ask section on Home: Ask is the door in the header.
- **Projects** (`content/pages/work.ts`; its address is still `/work/`). Under the band: `title`, and `intro`
  beside it. Then "In the open" (`open`): the open projects as a list with one of them open beside it; each
  project's own words and picture are not in this repository (see "In the open" below). Then "At scale"
  (`index`; `index.section` is its name): the six cases as one ruled list, by `order`, each row its title, its
  `summary` and what runs live on its page (no years, roles or figures: the Résumé keeps the record, and each case's
  own page has its own). The page ends there: "How I build" is gone (his word, 2026-12-02). There is no search box:
  the search is Ask's first step.
- **A case** (`content/work/<slug>.mdx`, `content/pages/case.ts`). In the band: its title, organisation, years and
  role. Then the figure with its measure and basis beside the summary, the body part by part, the way back and the
  cases on either side. Three cases also carry a live piece of "Under the hood" (`case` in `content/craft/hood.ts`
  names the page).
- **Journal** (`content/pages/writing.ts`; the page was Writing, then Notes, and its address, `/writing/`, and files
  keep the first name). Under the band: `title` and `intro`. Then one post featured (`featured`, and `read`, the way
  to it): the newest marked `featured: true`, else the newest. Then every post as a compact list (`list`: its heading,
  how many there are (`every`, `one`: read out), `sort` (a dropdown), the columns' names, `finding` while every post
  is on its way, `more` ("Show 8 more"), and without a script `newer` and `older` between its numbered pages, `page`
  in their titles; the page draws eight posts and every post is in the build's index, `/writing/notes.json`), each
  row a post's title alone (no line under it: Jack, 2026-12-02) and its type (`kinds`), its topic (`topics`), its reading time (`min`) and its date. No
  filter (Jack, 2026-12-02). A post's own page: its type and topic and its title (no line under it: Jack, 2026-12-02); over its words a bar with his
  name, its date and its reading time (`minutes`), and a way to share it (`share`: copy its address, and where it is
  discussed on LinkedIn); beside the words its sections (`contents`) and its facts (`facts`: published, updated, type,
  topic, length in words, the project, its commits and what they changed, where it is discussed, each only where the
  post has it); at its end his name (`after` for a post from the work) and its days, and its seals (a commit's slip:
  `commit`). LinkedIn: the first comment under a post (`linkedin.comment`), and its slides' `series`, `unroll` and
  `sealed`.
- **Résumé** (`content/resume.json`; labels in `content/pages/resume.ts`). In the band: `title`. The page's own
  heading is his name.
- **Contact** (`content/pages/contact.ts`). Under the band: `title` and the `where` line. Then one sheet: `intro`,
  the address with `copy` and `response`, and the two `ways` (GitHub, LinkedIn) across its foot.
- **The 404** (`content/pages/not-found.ts`). In the band: `title` and `line`. Then the two ways back.
- **Every page.** The header: `nav` in `content/site.ts` and the Ask door. The tail: the whole scroll in miniature
  (its place names are the nav's own labels, `SCROLL_MAP` in `src/features/landscape/places.ts`), then `tail` in
  `content/site.ts`. No page ends on a link to another.

## The résumé: one file, three outputs

`content/resume.json` ([JSON Resume](https://jsonresume.org/schema) plus a few page-only fields) is the single source of:

- the web résumé, `/resume/`;
- the PDF, `/resume.pdf`, which is printed from that page;
- the machine-readable copy, `/resume.json`, and the Person data search engines read.

Its words are Jack's own résumé, `resume_ats.tex` in his `career-kit` repository (never listed; its one link is the résumé's PDF: AGENTS.md, hard rules),
word for word (his call, 2026-12-01: "use my career kit resume, why you create one yourself?"): the same summary,
roles, highlights, skills, education and certifications, and the page keeps its sections in the tex's order. When the
tex changes, copy it across here; never write the résumé fresh or keep a fuller wording of it. Only what the site's
hard rules forbid stays out: its city (no location on the site) and, ever, a phone number. Its PDF is linked where
it lives, not copied (`pdfHref` in content/pages/resume.ts; AGENTS.md, hard rules). `awards` restates the two awards its highlights name, for the JSON-LD and About.

After changing it, regenerate the PDF:

```bash
npm run build && npm start -- -p 3100
```

```bash
npm run build:pdf
```

The PDF tool refuses to write a file that contains a phone number or runs past two pages. The schema
(`src/features/resume/schema.ts`) refuses unknown fields, so a `phone` field fails the build. Home prints the first
role and the awards from this file too, and Ask answers from it (see "After any change of words").

## Inline markup

Content strings (in `.ts` and `.json` files, and inside MDX) understand four things and nothing else. HTML is never
interpreted.

| Write            | Get                                                                                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `**90%**`        | a figure in bold at text size                                                                                                                                               |
| `[text](/work/)` | a link: an on-site address moves through the painting, any other address leaves the site                                                                                    |
| `{Azure OpenAI}` | words kept together on one line                                                                                                                                             |
| `{{years}}`      | the career length in words ("five"); `{{years+}}` gives the figure ("5+"). Both count from August 2021, when full-time work began (`CAREER_START`, `src/lib/typography.ts`) |

Typography is automatic: a non-breaking space between a number and its unit ("50,000 users"), short hyphenated
compounds kept whole ("LLM-powered"). Use real punctuation: ’ “ ” – —.

## Add a project

1. Copy `content/work/rag-assistant.mdx` to `content/work/<slug>.mdx`. The file name becomes the address,
   `/work/<slug>/`, so use lowercase words joined by hyphens.
2. Fill in the front matter. Every field is commented in that file. `order` places it on Work (1 is the newest, and
   every order is unique); the two lowest are the large entries. `evidence` is a list of public links; leave it empty
   for client work. `figure.basis` says where the figure comes from.
3. Write the body under these headings, each optional: `## Problem`, `## My part`, `## The hard part`,
   `## Outcome and status`, `## Evidence`, `## Stack`. A glossary note goes right after the paragraph it explains:
   `<Note term="RAG">Retrieval-augmented generation. …</Note>`.
4. If it has a diagram, add `content/work/diagrams/<name>.wide.svg` and `<name>.tall.svg` (copy an existing pair:
   strokes carry `data-order` for the draw-in) and set `diagram.name`, its caption and its steps. The page draws it
   after "My part".
5. **Update the counts.** The words say how many projects there are: "Six projects, newest first", "All six
   projects →" and the description's "Six projects by …" in `content/pages/work.ts`, "All six projects →" in
   `content/pages/home.ts`, and "six projects" in `content/pages/llms.ts`. The unit tests fail until Work's and
   Home's counts match the number of files (`tests/unit/content.test.ts`); one more pins the number of cases to six
   (`tests/unit/craft.test.ts`, "six different quays"): change it with them.
6. Rebuild the Ask index (see "After any change of words").
7. Cut its link-preview card: with a QA build served on port 3100 (README, "A QA build"), run
   `npm run build:og -- --pages work-<slug>`. Until then a shared link shows Work's card, and CI fails.

Home's "What I work on" rows link to cases by address (`content/pages/home.ts`); add one there if the new project
belongs on Home.

## Add a post

A post is anything he writes for the Journal: an article, a thought, a story, a short post as he would put on
LinkedIn, from his work or not. It is one file: `content/writing/<slug>.mdx` (the address is `/writing/<slug>/`), and
its figure, if it has one, in `public/writing/<slug>/`. In Claude Code, `/post` does all of it, from his recent
commits or from his own words (`.claude/skills/post/SKILL.md`), with `tools/post.ts` for the chores. By hand:

1. Write the front matter: `title`, `published` (an ISO date such as `'2026-11-02'`), `description` (the post in one
   line: under its title, on its link preview, in the feed and in search), `kind` (what kind of post it is: one of
   `kinds` in `content/pages/writing.ts`: an article, a thought, a story, an explainer, an experiment, a fix) and `topic` (what it is about: one of
   `topics` there; add one, as new words, if none fits). Optional: `featured: true` (the Journal features it), `from`
   (`repo`, the project it came from, and `commits`: each commit the post is
   sealed with, as git has it: `sha` in full, `date`, `subject`, `files`, `added`, `removed`;
   `node tools/post.ts commits` prints them), `tally` (a number made visible, drawn in the page's ink: `label`, `big`,
   `beside`, `marks` of up to four kinds, `alt`; the body places it with `<Tally />`), `figure` (`file`, `alt`,
   `caption`), `slides` (LinkedIn's middle slides, when the paragraphs are not the cut), `linkedin` (the address of
   the same note on LinkedIn, once it is posted there), `keywords`, `metaDescription`
   (else the description). `draft: true` keeps it to the preview (the dev server and QA builds) and off the live
   site.
2. Write it in Markdown: a short note is five short paragraphs at most, its last paragraph its point (the featured
   plate shows it). Links, `##` headings (two or more give its page "On this page"), lists, tables, code,
   `<Tally />` and `<Quote cite="https://…">…</Quote>` work too; every note is set in the one reading form.
3. A figure: `node tools/post.ts figure <picture or drawing.html> <slug> --name <name>.webp` (at least 860 px wide).
4. Before it is published: `node tools/post.ts check <slug>`; Ask's index, with the dev server up (a unit test
   fails while it is older than the words): `npm run build:ask -- --base http://127.0.0.1:3006`; in a new month,
   `updated` in `content/site.ts`.
5. LinkedIn: `node tools/post.ts linkedin <slug>` gives the post's words (on the clipboard), its slides (a PDF for a
   document post, and each page as a PNG, in `~/Downloads/note-<n>-<slug>/`) and the first comment (the note's
   address on the site).

Everything else follows from the file: its number (notes are numbered by the day they were published; only LinkedIn's
slides and the link preview show it), its row in the Journal's list (newest first) and, when it is the one featured,
its plate, its page, its reading time, its seals
(one carved from each commit's hash), its link preview (`/writing/<slug>/og.png`, made with the site from the note itself:
`src/features/writing/card/`), its LinkedIn slides (`tools/slides.ts`), the feed (`/writing/feed.xml`), the sitemap
and `/llms.txt`. When you later change its words, set `modified` and say what changed in `modifiedNote` (one quiet
word, such as "Updated"); the byline and the search data follow.

## After any change of words

"Ask the painting" answers with the site's own lines, so its index is built from them
(`public/ask/index.json`). After changing a page's words, a case, a note or the résumé, serve a build on port 3100
and run:

```bash
npm run build:ask
```

A unit test fails while the index is older than the words (`tests/unit/craft.test.ts`). `npm run build:ask` itself
fails when a line that a question is filed under has changed (`src/features/ask/questions.ts` names each line by its
opening words): fix the entry there. The three examples in `content/pages/ask.ts` (`tries`) are filed questions, so
they are answered at once, with no model: keep them so (`tests/unit/ask.test.ts` checks it).

A link-preview card carries its page's title and the line under it. After changing either, cut the card again from
a QA build on port 3100: `npm run build:og -- --pages <id>` (`home`, `about`, `work`, `writing`, `resume`, `contact`,
`work-<slug>`). CI runs `npm run build:og -- --check`, which names the stale ones and any case without a card of its
own. A note's link preview is not cut: the site makes it from the note.

## "In the open" (GitHub)

Projects' "In the open" shows the repositories pinned on his GitHub profile, in the order he pinned them, and no
others (the rest is one link to his GitHub). To put a project on the page, pin it on GitHub; to take it off, unpin it.
How a project is shown is its own: a `.showcase/` folder in its repository (its `project.json` holds every word the
page shows about it: its name, its one line, where it stands, and what its picture shows and means). A pinned
project without the folder is shown plainly, by its name and GitHub description. The format, its limits and the
pictures are in [docs/SHOWCASE.md](docs/SHOWCASE.md); the `/showcase` skill writes, draws and checks one. To change a
project's words, change them in its own repository.

The site reads the folders on the server (never in the visitor's browser): from GitHub, hourly, once `showcaseLive`
in `content/site.ts` is true and a `GITHUB_TOKEN` is set; otherwise, and whenever GitHub cannot be reached, from its
committed copy, `content/projects/snapshot.json` with the pictures in `public/showcase/` (refresh it with
`node tools/showcase.ts snapshot`). Three repositories are never shown, whatever they carry (`never` in
`src/features/projects/showcase.ts`). `content/github/` is what is left of the old list and goes with it.

## The rules every word follows

These are checked on every push (`npm run check:compliance`, and the unit tests). A breach fails the build.

- No phone number anywhere: pages, the PDF, the JSON, comments.
- No location: no street address, and not the city, the province, the country or the time zone either.
- No project-management certification.
- The public email is qxjack@gmail.com.
- Chinese appears only as drawings: the seal's character and Home's inscription (`content/inscriptions.ts`: the
  pinyin, the English and the drawing's size; the drawing is `public/inscriptions/home.svg`). Never typed as text. A
  new or changed line is shown to Jack first, then drawn.
- Visible text says "Qijin Xu". "Jack" appears only in the Résumé's "Goes by Jack". The search phrase
  "Qijin (Jack) Xu" lives in page titles and search data only.
- Any new Chinese text is shown to Jack before it is used.
- New words in Jack's voice that he has not approved are marked `NEW WORDS (for Jack)` or `DRAFT` where they stand
  and listed in `NEW-WORDS.md` at the repo's root, for his approval.
- Approved words taken off a page are held, word for word, beside the ones shown (`held` in
  `content/pages/home.ts`: Now's off-hours line, which About's last paragraph already says), for Jack's call.
