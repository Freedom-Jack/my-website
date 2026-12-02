---
name: post
description: Write one post for Jack's site's Journal (an article, a thought, a story or a short post, from his recent commits or from his own words), and ready the same post for LinkedIn (its words and its slides, a document post). Use when Jack asks to post, write a note or a post, turn today's work into a post, publish a draft post, or sync a post to LinkedIn.
---

# /post: one post, to the site's Journal and LinkedIn

The Journal (`/writing/`) holds anything he writes: an article, a thought, a story, a short post as he would put on
LinkedIn, from his work or not (his word, 2026-12-02). A post from the work starts from his commits (sections 1 and 2
below); any other starts from his own words: he says what it is about, you draft it in his voice (section 3), and its
facts are only what he told you.

A post is one file, `content/writing/<slug>.mdx`. Everything else follows from it: its number, its row in the
Journal's list (its type, topic, reading time, date), its facts beside its words (published, type, topic, length, project, commits, changes) (and its plate at the head when it is the newest or marked `featured: true`), its own page (every
note in the one centred reading form, signed and sealed with his seal and one seal carved from each commit), its link preview (`/writing/<slug>/og.png`) and its LinkedIn slides (`tools/slides.ts`: the note unrolled as
one handscroll, cut into 1080 × 1350 pages, posted as a PDF document). `tools/post.ts` does the chores. Read `AGENTS.md` (the hard rules)
before writing a word, and `git status` before writing a file: another session may share this folder.

Jack approves every note. Nothing is committed, pushed or posted without his yes in this conversation.

## 1. Gather

```bash
node tools/post.ts commits                     # since the newest live note, or the last 7 days
node tools/post.ts commits --since 2026-11-20 --repos briefbench
```

Then read what looks worth it: `git show <hash>` in the clone it names, the README, the docs the commits touched.

What is never material: a private repository he did not name; anything from his employer's or a client's work, even
if it sits in a repository of his; job-application or career materials; secrets, internal names, people. When unsure,
ask.

## 2. Find the one idea

A note is not a changelog. Look for the one thing a peer would be glad to learn from this work: a decision and why,
a surprise, a number, a mistake and its fix, something that turned out simpler or harder than it looked. Offer Jack two
or three angles, one line each, with the one you would write first; if he said "just write it", pick it and go on.

## 3. Write it in his voice

- Five short paragraphs at most, about 80 to 200 words.
- First person, plain words, short sentences. One concrete thing in it: a number, the name of a thing, a before and
  after. The last line lands the point.
- No hype ("excited to share", "game-changer"), no emoji, no hashtags, no question bait, no "Here's what I learned:".
- Every fact from the commits, the code or his own docs. Never round up, never invent a number.
- `title`: says the thing, under 60 characters. `description`: the point in one sentence (160 characters at most): it
  is the line on its link preview, in the feed and in search.
- Read his notes in `content/writing/` and his approved words before writing. Match them; do not polish him into
  someone else.

## 4. The figure (what stops a reader in a feed)

Decide one:

- **The real thing**: a screenshot of what was built (this site: Playwright against the dev server; another app: ask
  Jack for one). `node tools/post.ts figure shot.png <slug> --name <name>.webp`
- **A number made visible**: draw it as a small HTML page and let Chrome draw it in the house style.
  `.claude/skills/post/example-figure.html` is No. 2's chart; copy it outside the repo (it is a scratch file), change
  it, then `node tools/post.ts figure drawing.html <slug> --name <name>.webp --size 1200x660`.
- **A count made visible, drawn on the page** (what No. 2 does): a `tally` in the front matter (`label`, `big`,
  `beside`, `marks`: up to four kinds of `{ n, label }`, `alt`), placed in the body with `<Tally />`. It is drawn in
  the page's own ink, at the page's scale and the slide's, so it reads on a phone.
- **None**: fine for an idea with no picture; a figure does better in a feed.

A figure says one thing and reads on a phone: big marks, few words, the site's inks and azurite, never the seal's red.
At least 860 px wide (the tool makes 2400). Its `alt` says what it shows, in a sentence.

## 5. Write the file, as a draft

`content/writing/<slug>.mdx` (the slug is the title in kebab case):

```yaml
---
title: I tried to test the prompting tips people post
published: '2026-11-26'
description: 59 posted tips so far. None has earned a place in my prompt skill yet, and most could not be tested fairly at all.
kind: experiment # one of `kinds` in content/pages/writing.ts: an explainer, an experiment, a fix (add one there, as new words, if none fits)
topic: evaluation # one of `topics` in content/pages/writing.ts (add one there, as new words, if none fits)
from:
  repo: briefbench # where the work was done (linked where Work may list it)
  commits: # the commits it is sealed with, as git has them (`git show -s --format='%H %ad %s' --date=short <h>`
    # and `git show --shortstat --format= <h>` in the clone): each is carved into a seal, its slip shows the rest
    - sha: ca6fcf543c641067d8b7ccdf1007050017a72425
      date: '2026-11-22'
      subject: "Bench: bench-1's first table, three tricks (development, not evidence)"
      files: 4
      added: 21
      removed: 15
tally: # optional: a count drawn on the page, where the body says <Tally />
  label: Posted prompting tips
  big: '0'
  beside: adopted, of the 59 queued so far
  marks:
    - n: 48
      label: blocked
  alt: Fifty-nine marks, one per posted tip: 48 blocked, 9 inconclusive, 1 duplicate, 1 rejected, and none adopted.
slides: # optional: LinkedIn's middle slides (1 to 4), when the paragraphs are not the cut; quote the note
  - lead: People post prompting tips every day, and few of them are tested.
    text: 'So I built briefbench: each tip becomes a claim, run as an add-on to a plain prompt.'
  - tally: true
    text: '48 are blocked: they need something a bench cannot fake.'
  - lead: The cost surprised me more than the results.
    big: '87%'
    text: of the worker tokens were Claude Code re-reading its own starting context on every call.
draft: true # the preview only, never the live site
---
```

Then the paragraphs. Plain Markdown; a link only when the note needs its source (on LinkedIn, links go to the first
comment).

## 6. Check it and show him

```bash
node tools/post.ts check <slug>
npx vitest run tests/unit/content.test.ts
```

Start the dev server (`preview_start` "site", port 3006; drafts show there) and show Jack the note as it will be:
`/writing/` and `/writing/<slug>/`, and the LinkedIn slides: `node tools/post.ts linkedin <slug> --out <a folder
outside the repo>` draws them (read the PNGs into the conversation) and prints the post's text. Change what he says;
check again.

## 7. On his yes: publish

1. Take out `draft: true`; set `published` to today. A new month: set `updated` in `content/site.ts` to it (a test
   checks the tail's "Last changed").
2. Ask's index (it answers with the site's words): with the dev server up,
   `npm run build:ask -- --base http://127.0.0.1:3006`.
3. `npm run ci` must be green.
4. LinkedIn: `node tools/post.ts linkedin <slug>` copies the post's text, saves the slides (a PDF and each page as a
   PNG) to `~/Downloads/note-<n>-<slug>/` and shows them in Finder, and prints the first comment (the note's address
   on the site). Jack posts it himself: paste the text, add the PDF as a document (its title is the note's), post,
   then add the comment. When he sends the post's address, put it in the front matter as
   `linkedin:` (its page then says "Discuss on LinkedIn" over its words, and "Discussed" in its facts).
5. Commit, on his yes: the note, its `public/writing/<slug>/`, `public/ask/index.json` (and `content/site.ts` if it
   changed), as "Note No. <n>: <title>". `master` deploys the live site: never push to it. From `master`, make a
   branch `note/<slug>`, push it and open a pull request; Vercel builds a preview of it, and Jack's merge publishes
   the note. While the redesign is still on its own branch (`redesign/the-scroll`), commit there and push nothing.

## Changing a note later

Change its words, set `modified` to today and `modifiedNote` (one quiet word, "Updated"); rebuild Ask's index. Its
number never changes: notes are numbered by the day they were published.

## Without a laptop

Claude Code on the web or the phone can run this skill on the repository: everything but the clipboard and Finder
works (the slides need Chrome where it runs).
