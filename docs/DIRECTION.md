# Design direction: what Jack has decided

Taste and decisions so far, so a new session (any tool) does not ask again or repeat a rejected idea. Hard rules and
performance live in [AGENTS.md](../AGENTS.md). Only the painting and the hard rules are fixed; this file records what
he has said so far and is open to change when he says otherwise. Update it when he decides something new.

## Fixed

- One giant Chinese ink handscroll is the theme of the whole site; moving between pages travels along it.
- It is real ink painting: never recoloured or themed.

## Decided (2026-11)

- **Type.** Pages are set in the "Ink" pairing: Shippori Mincho B1 500 (`--font-ink`) with Hanken Grotesk
  (`--font-text`). Reading text and painting lettering are two separate jobs for him; the earlier Newsreader, Geist
  and Geist Mono were rejected.
- **Nothing large on the painting.** No big lettering, not his name, no photograph. What belongs in the sky is what a
  real ink painting carries: a small calligraphic inscription with a seal, on Home only (running script, the opening
  of Su Shi's "Ding Feng Bo"). Other pages' skies are bare.
- **A page stands alone.** No "next page" or "more about" links in a page body or the band; the header is the only
  navigation. The footer is a closing line and must not repeat the header or the painting.
- **Ask the painting** lives in the header bar, like a Mac search field (Cmd/Ctrl-K or "/"), as a floating panel.
- **Home** is short and about him, at most two strong components. **About** (`/about/`) holds everything personal and
  shares Home's place on the scroll. The site is not all about work.
- **The body** needs a shared design language (leaves, covers, figures: `src/styles/leaves.css`) with a visual logic
  that guides the reader. Plain paper with hairlines read as empty and dated to him; the art cannot live only in
  the band.
- **The band** must not crowd the words: when reading, it rolls up to a ribbon under a header that takes its paper.
- **Contact keeps the email** (2026-12-01, his call). He asked for "a cool way to just send a quick message" instead of
  email. Offered: a note on Contact that the ferry carries across, forwarded by the site's own server to his phone
  (Telegram, Discord or Pushover), with its catches: the colophon's "nothing you type is sent anywhere", spam, anyone
  buzzing his phone, keys kept out of the public repo. His answer: "keep it the email". No form, no message box.
  Then: "clean up my contact page, so it doesnt look very empty, just get rid of useless thing ... you dont pack up
  vertically, with empty spaces. You think for me, from beauty perspective". A first sheet (the invitation at its
  left, the address large at its right, GitHub and LinkedIn at its foot; the Bio, the résumé link and the open paper
  before the tail gone) drew: "Looks okay but not good enough, it should contains all my links (linkedin, github
  etc.), and also no infomation for me like [his city] etc. do that clean up for all my pages ... subtle is good for
  this page, but I would still like something better, I dont have a clear direction for you". Built (awaiting his
  verdict): the sheet holds the invitation in the ink face at its left, the line about answering at its foot, and at
  its right every way to reach him as ruled rows, the whole row the link: Email (with Copy and the seal it presses),
  LinkedIn, GitHub, Résumé (the PDF). And no location anywhere on the site: not the city, the province, the country
  or the time zone, in the pages, the PDF, resume.json, the search data, llms.txt or the Ask (which turns questions
  about where he lives away as private); a hard rule now, checked by `check:compliance` and the smoke spec. His
  verdict (2026-12-02): "Dont make it read only about AI man, just a netural message, else is good, finish then
  commit". So the invitation is plain: "Work, an idea, a question, or just to say hello: I’m always glad to hear
  from you." Committed.
- Writing's design and the Résumé versus Work distinction are still open; Jack directs each page himself, one at a
  time.
- **Writing is short numbered notes from his work, synced to LinkedIn** (2026-11-26, his ask; the form since
  replaced by the colophons, below). His words: posts "from my daily works commits on my projects on github", "at max 5 short paragraph
  ish", "short in language, but with some visual to be eye catching", the same on LinkedIn and the site, ideally
  "without making commits everytime". Built: each note is one file and an album leaf on Writing (its number in the
  ink, its date, the work it came from, read whole); its own figure when it has one; a 4:5 card made from the note
  for LinkedIn (the lake where he writes dissolving into paper, its number, title, line and seal) and a link preview;
  `/post` drafts a note from his commits, shows it, and on his yes readies the LinkedIn post (text on the clipboard,
  card in Downloads, the site's address in the first comment). The commit stays (it is what keeps the site fast and
  every word checked), but `/post` makes it, never him. He posts on LinkedIn himself (the moment and the first
  hour's replies are his; the API would need a re-login every 60 days). Two sample notes are drafts, for him to
  judge. The old Writing (one featured note, its comparison, "Under the hood") is gone; the three pieces stay on
  their case pages.
- **Writing: one note featured, every note in a compact list with a filter at its side, one centred reading page**
  (2026-12-01, his asks; awaiting his verdict). History: a stream of leaves and a 4:5 card ("not good looking, and
  not helpful"); chips, a grid of covers and a carousel ("all look cheap"); the colophons unrolling sideways ("nice
  looking, but very difficult to read", then, holding still at each note, "still look bad, why is it side way"). His
  ask: "a feature session. And then a rather compact way to show all the articles, with filters for them. And then
  once click on any articles, it should bring to a nice easy to read place, with unified format across all of the
  articles", from research of well-built sites. A first build (featured plate; numbered rows under topic tabs; a
  note's page with a rail at its left and the words beside it) drew: "Filter should be on the side and be more
  selections, and feels better, the rows dont use indexes, find some more properties. and then add them to the rows
  and filter"; "each article pages I dont think the body is design well, it is not centered contained. take some
  ideas from openai and anthropic news/article tabs". Built, after OpenAI's news and research index and articles and
  Anthropic's newsroom and articles: the featured note's plate beside its title; every note a ruled row with no
  number, its title and line, then a column for each property (type, topic, project, reading time, date; on narrow
  screens one quiet line); the filter in its own column at the left, staying in view (a search; Topic, Type,
  Project, Includes, Reading time, Year, each choice a box with how many notes it would show; the last four folded;
  "Clear all"), the count and the order (newest, oldest, shortest, longest) over the list, all kept in the address;
  on a phone the choices fold under one "Filters" button. A note's page as Anthropic's: the head centred (type and
  topic, title, line, byline with reading time), the words in one centred 41rem column with everything in it kept to
  the column, and wide a rail at each edge ("On this page" at the left when it has two sections or more; "About this
  note" at the right: the project, its commits, when it was updated); narrow, the facts after the words. Kept: his
  seal and the commits' seals at a note's end, and LinkedIn's slides (the number lives on there and on the link
  preview only). His next word (2026-12-01): a dropdown "specifically designed like" Anthropic's header menus (a pill
  inked while open, a rounded sheet of choices under it), "the side filter is too big and the line is too thick
  vertically", the note's page "feels a bit thinner than openai and anthropic" (measured: the same column, 656 px
  against 676 and 632, and larger type, 19 px against 17, but about 15% less ink: Hanken Grotesk's strokes are fine
  at 400 on a tinted paper), "About this note ... a few more useful info lines, dont force it", and a better reading
  experience from research. Done: Sort is that dropdown; the filter is a narrower, tighter column (and on a phone a
  rounded sheet, two groups to a row); the reading text is set after Baymard (50 to 75 characters), WCAG 1.4.8 (line
  spacing at least 1.5, paragraphs clearly apart, never justified), Butterick and the light-type studies: 40rem,
  weight 440, lines at 1.62, no stranded last words, quieter links (a CSS-only scrollspy for "On this page" waits for
  the build's CSS parser to know `:target-current`); the facts are published, updated, type, topic, length, project, commits, changes and where it is
  discussed, each only where the note has it. Then, asked how the filter holds when the categories become many: a
  group shows its five most used choices (and any chosen), the rest behind "Show all 14", a long group shown whole
  gets a search of its own, a folded group names what is chosen in it, and the column scrolls on its own with a fade
  at its foot while there is more (tried with eleven topics and fourteen projects, then taken out). Then, asked to
  compare the engineering with Anthropic's and OpenAI's ("I feel like you are hardloading them right?"): yes, the
  page drew every note and gave the filter every note again, about 1.1 KB a note, past the HTML guide at about 50
  notes; theirs draw a first page on the server and ask their servers for the next (Anthropic `/listing/news/...`,
  OpenAI `/backend/articles/?...&limit=9&skip=9`). Built, on his yes: the properties declared once
  (`features/writing/properties.ts`); the build's index of every note (`/writing/notes.json`, asked for by a tag of
  its contents); the page draws eight notes and the filter asks for the index only when the reader turns to it,
  then chooses, counts, orders and adds ("Show 8 more") in the browser; a shared address is chosen before the first
  paint; numbered pages (`/writing/page/2/`) for a reader without a script. Not built, and why: a page for each
  topic. Here a new path is a new page (the painting travels and the page goes to its top), and nothing could link
  to one (a page stands alone), so the choice stays in the address's query. Then (2026-12-02): the note's body "too
  thin/narrow ... texts are sparse" next to OpenAI's and Anthropic's; the filter "when expand, it makes the page longer
  ... redesign, or just get rid of it"; "any better words [than Writing] which is more elegant?"; "research for good
  designs, build and commit". Done: the reading column is 42.5rem (OpenAI's 676 px) at 17 to 18 px, lines at 1.6, a
  paragraph's step one line (about 75 characters a line; a fifth more words a screen); the rails need 86rem. The
  filter, after OpenAI's Filter (a sheet of checkboxes floating over the list) and Anthropic's menus: beside the list
  a short column of ruled rows, a property a row saying what is chosen in it ("Topic · All"), each opening its
  choices on a rounded sheet over the list, one at a time; the page never grows; on a phone one button opens it as a
  sheet from the window's foot. The page is named Notes (one quiet word, as About, Projects, Résumé and Contact, and
  what it holds; the poetry stays in its line, the colophons), its address still /writing/. Weighed and left: Journal
  (dated and diaristic), Essays (they are not), Colophons (truest to the scroll, but a word few visitors know, in the
  nav), Brush Notes (two words, a little arch). Lessons: reading is vertical and centred; a blog's shape is a solved
  problem, done well beats done new; the originality goes in the details; measure before saying "thinner".

## How he works

- Judge beauty yourself; he speaks in feelings, not specs. Treat his whole reaction to the site, not a list of fixes.
- Do not carry old-round principles forward as rules; earlier runs failed by anchoring on stale rules.
- Show a running preview before anything ships; commit only on his yes; never push to `master`.
- Wants runs to go on without pausing at each step, with content from him supplied after the build.
- Spend limit: keep multi-agent fan-outs small; ask before large ones.
