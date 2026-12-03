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
- **A page stands alone.** No "next page" or "more about" links in a page body or the band; the header is the
  navigation. One exception, his (2026-12-01): Home's Games, whose games lead to Contact. The footer must not look like the header (see the footer scroll, below).
- **Ask the painting** lives in the header bar, like a Mac search field (Cmd/Ctrl-K or "/"), as a floating panel.
- **Home** is short and about him, at most two strong components. **About** (`/about/`) holds everything personal.
  The site is not all about work.
- **Home is his personal page** (2026-11-26): "my homepage needs to be about me from a personal website perspective,
  right now still looks like a site for attracting hiring. Need something interesting and non-work related". So
  Home carries no title byline and no work pitch: his name, a few words about his life, the showpiece, his games. The work
  is on Work and the Résumé; About still shows his title line. And no personal, sensitive lines on Home (2026-12-01:
  "get rid of all the personal info sensitive lines"): the city is off Home's opening and its search description;
  since then the city is off every page (see Contact, below). He asked for a component of the games he plays, so people can click
  and reach out. Built 2026-12-01 (awaiting his verdict): Games, Home's second part (first named Playing: "Playing sounds
  weird"), one leaf opening on Contact's ferry; Now's Building and Exploring are off Home "for now", his word, and
  with them Now's lead line (it stays on About). The
  games he plays with others, all on China's servers (Arknights, Wuthering Waves, Azur Promilia: "the others are
  all mobile game which have stronger social property"), each lead to Contact ("No emails, just sort of link to the
  contact page"; he is building a quick way to ping him there; the address carries `?game=<slug>`). Under them a
  few recent console games, named only ("dont care about the steam or ps5"): GTA VI, Black Myth: Wukong, Phantom
  Blade Zero, Brotato, Monster Hunter: World, kept by hand. No gamer tags. Pictures (2026-12-01, his ask: "game
  title images, but nicely in my page and theme"; built, awaiting his verdict): not a row of covers (the cheap
  grid of Writing's round); with a mouse the game pointed at shows its art over the ferry, in the painting's ink
  first and then in its own colour, thinning into the leaf; on a touch screen a small picture heads each game. Art
  from the publishers' own pages the corporate filter allows (the Microsoft Store's catalog, Google Play, S-GAME's
  site, arknights.global); never Chinese lettering. His next word: "Arknights image is wrong, also pick something
  more representative, some of them looks bad" (the first Arknights was a Monster Hunter crossover banner; Wukong's
  was a dark wide scene; Phantom Blade's a masked face). Now: Arknights is Amiya, its face, from her official art laid
  on the leaf's paper; Wukong close on Wukong (every titled Wukong picture has a Chinese brush character and a seal
  behind the English title: his call whether to allow it); Phantom Blade its English title beside its hero. Then
  (2026-12-02): "Now Azurpromilia image is gone. Also dont use the section which is my contact page background, do
  something new please, please dont fool me again" (Azur Promilia never had a picture: on a phone its slot showed a
  corner of Contact's painting, and the leaf's resting picture was Contact's ferry). Now: Azur Promilia is its own
  App Store icon (China's store; its heroine, cut wide clear of the icon's corners and of every Chinese caption),
  and at rest the leaf holds a folding screen of his eight games, a narrow panel each on a face or figure (never a
  broken word), washed in ink, the panels catching the light by turns; a game pointed at opens its whole picture
  over the screen. Home borrows no other page's picture. Then (2026-12-02): "find better images for some of them,
  like it needs to include the name of the games, ideally in Chinese for all the chinese games, english for the rest.
  Also not version related, some image you picked it is for the latest version, find the original authenticate one".
  Now: Arknights the 2020 Half Year Anniversary wallpaper (the first cast under "ARKNIGHTS" and its Chinese title);
  Azur Promilia its launch key art (its Chinese title at the corner, cut above the launch slogan); Wukong the Chinese
  store's key art (its title in brush, with its seal); Phantom Blade its own share picture (its title in brush); GTA
  VI, Brotato and Monster Hunter: World their English titled art. Wuthering Waves was first Rover from its icon,
  untitled, since the stores carry only a later update's art; offered that or the update's titled art, he said "Maybe
  neither for wuwa? Give me a better one". Now: the picture of its launch film (Waking of a World, May 2024) from
  Kuro's own Chinese channel on YouTube, the heroine beside the title (in the traditional characters that channel
  uses; Kuro's sites are filtered, Bilibili refuses). Steam's recent games could
  later be read automatically (his Steam is global Steam; it needs his Web API key in Vercel). He also wants the game in its own
  repo, the site picking up its updates: done 2026-12-01, `ink-arcade` (his ask: a generic, professional name), a
  public repo, pinned in package.json to a release tag; a release reaches the site as a one-line pull request.
- **Home's showpiece must mean something, be fancy, and belong to the painting** (2026-11-25, 2026-11-26). Asked
  what could make Home "cool, fun and advanced", he offered a globe of where he has been, held back only by privacy.
  Rejected since: a sheet of paper to paint on and his hobbies as carved seals ("meaningless components, anything
  that is fancy?"); the globe and every idea of that round (Toronto's weather on the mountain, a painting that paints
  itself, hidden figures, his GitHub year as a ridge: "all horrible"); a Song timber bracket set drawn in ink that
  built itself and named his three tiers of work ("not fit with my chinese painting theme at all", and about work).
  Now: the sword flight (`src/features/home/flight/`): Home's own painting (the band's own
  pictures), and on it a small cultivator on a flying sword, out of the xianxia novels he reads, for a visitor to
  fly; motes of light take it up the realms, then a heavenly tribulation and ascension. Lessons: an object in
  another idiom set beside the painting fails, however well drawn; draw in the painting, with the painting's own
  pictures and figures; personal means his life outside work; when he names an idea, build that idea.
  His verdict (2026-12-01): "I like the xiuxian theme", but "the game itself is not that fun"; ideas first, before
  building. Why: nothing to lose and nothing to get right (chase dots, watch the storm). Proposed: the tribulation
  as the game (dodge telegraphed lightning), leaping the peaks (hold and release), riding the whole scroll
  (one-button flyer), breathing through the meridians (timing). Waiting on his pick.
- **The painting: two rules** (2026-11-22, his words: "the full big painting scroll it needs to be coherent and
  each section needs to be representative of that page. So you need to design the entire painting scroll based on
  that two rules"). And the places go in the nav's order, left to right: "from my home to about to works is from
  left to right". History: he found Home and Work "nice" and Writing, Résumé and Contact "nice individually, but
  they don't fit in a big scroll"; a first answer unified the ink and colour and put About at the scroll's west
  end as a small study in mist, and he rejected both the order and that picture ("just not good looking"). Now:
  About has its own stretch between Home and Work (see the next entry for its picture), every place's mountains
  are in Home's ink and azurite, and the blossom trees, petals and birds are gone. Open: more life between the
  places.
- **About's picture, third time** (2026-11-22). The bamboo valley was "very ugly ... really not coherent with the
  rest of the scroll": its canes and house were several times the size and weight of anything else. Now About is his
  house on the river's first reach, drawn entirely with the town's own kit at the town's scale. Lesson for any new
  place: reuse the existing kit; do not draw a new idiom.
- **The footer is one handscroll, open at your place** (2026-11-22). A marker was "not obvious", a frame "just a
  square", two rollers on the strip "two scrolls ... think of something better, more creative. Don't just follow
  my word line by line." Now the footer's scroll has only its own two rollers; it stands open at the page's place,
  rolls under the hand, and the rollers thicken and thin with what is wound on them. A press on a place keeps the
  reader at the footer ("don't bring it all the way to the top ... looks awful").
- **One painting, one cut** (2026-11-22): he saw the footer's painting differ from the top's and asked for "the same
  resource ... automatically aligned ... the bottom one a low quality version". Cause: files cached by name for a
  day. Now every band file's address carries its cut's tag; the strip stays a low-density copy cut in the same run.
- **The painting blends into the background as the page is read** (2026-11-20, his idea; corrected 2026-11-21).
  It must not stay on top of the page while it is read: a tall band and then a thin ribbon under the header were
  both rejected ("stay on the top is still kind of awful"). The first build of his idea made it the background from
  the very top, the words on sheets of paper over it, and he rejected that too: "the one big ink scroll stay the
  original way, but then when I scroll down, it have some anime effects that blends into the background". So: at the
  top, the band as it was, the page under it on paper; on scroll, it sinks into the paper and lies faint behind the
  page, sliding sideways as the page scrolls. He once disliked the painting "washed out white behind the text"; the
  faint background is his own later idea and wins, but keep it quiet enough to read on (the veil is one number).
- **The footer is the old footer scroll, as an actual handscroll** (2026-11-21): the whole scroll in miniature with
  the places named, made to look like a real scroll of painting (mount, stave, roll). Not a roller at the window's
  edge and not a last screen of the painting ("a weird scroll on the right hand side. That's not what I meant").
  Its place names are links again, as the old component's were; he has not said whether that sits with "the header
  is the only navigation". Ask before removing or keeping them for good.
- He asked for the performance of the background to be checked; it is measured (the speed reports), not assumed.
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
  sheet from the window's foot. The page was named Notes (one quiet word, as About, Projects, Résumé and Contact, and
  what it holds; the poetry stays in its line, the colophons), its address still /writing/. Weighed and left: Journal
  (dated and diaristic), Essays (they are not), Colophons (truest to the scroll, but a word few visitors know, in the
  nav), Brush Notes (two words, a little arch). Lessons: reading is vertical and centred; a blog's shape is a solved
  problem, done well beats done new; the originality goes in the details; measure before saying "thinner".
  Then (2026-12-02), with a screenshot of a note's body over the faint mountain: "Dont you think the article session
  is good now? That was still look relatively the same, what about openai anthropic design?" (with Anthropic's
  "Investing in the public benefit" and OpenAI's "OpenAI and AWS expand partnership at re:Invent"); "just get rid of
  the fitler if you cant come up with any new design"; "Notes sounds weird, I am posting articles, thoughts,
  exeperience short post like for X and linkedin, blog post (personal, not development nessccearily), anything could
  be possible." He was right about the page: the last round had changed measures inside the same layout, and a measure
  doesn't show. Compared at his window (1512 px), what theirs have that a note's page lacked: clean paper under the
  words (a note's sat on the faint painting, a mountain behind its lines); a frame round the start of the words
  (OpenAI's ruled bar: the date, "Listen", "Share"; Anthropic's facts rail beginning level with the top of the
  article); Anthropic's hero picture and serif body, OpenAI's end panel and "Keep reading" (the last not ours: a page
  stands alone). Built: a post's page has a clearing, a mist of the paper behind the words that thickens in from
  the window's sides, so they read on clean paper while the painting stays at the edges; a ruled bar over the words,
  his name, the date and the reading time at its left and "Copy link" (and "Discuss on LinkedIn" once posted there)
  at its right, the byline moved there from the head; the facts' rail begins level with the bar; the text a little
  fuller (weight 450). Not changed: the column stays centred ("not centered contained" was his word against a
  column beside a rail), and the head is centred over it (once the opening stood at the band's left, the head
  there too; that opening was rejected the same day, and the head is centred again); the type stays
  Hanken Grotesk (his own split of reading text from lettering), though Anthropic's serif is much of why theirs reads
  rich. The filter is gone, after three: the list is its rows (title, type, topic, reading time, date: the Project
  column went with it), "Show 8 more" and the order's dropdown, which he asked for. The page is named
  Journal, its things "posts" (his own word: "I am posting"): one person's dated writing of any kind and length,
  which is what he described; weighed beside it Writing (what it was), Posts and Blog (plain), Thoughts (too small
  for an article). Its address stays /writing/. Its `kinds` gained Article, Thought and Story, and `/post` writes from
  his own words as well as from his commits. Then (2026-12-02): "Dont make a sub note on each post, just the
  title": a row in the list is its title alone, then its type, topic, reading time and date; and asked whether a
  post's own page should lose the line under its title too, "Yes drop that": a post opens on its type and topic
  and its title. The featured post keeps its line. Awaiting his verdict.
- **Work, to be redesigned** (2026-12-01, his ask; nothing decided, nothing built). His words: "calling it work
  feels kind of weird, any better name?"; "I want it to dynamically connects to my github and retrieve projects";
  and whether "all my projects should have some unified format ... each project will contain a gif or svg or
  something cool, and then my website will be used them so it is cool and dynamic, without everytime I need to
  update my website's code". Proposed, as a static mockup only: the page is named Projects (`/projects/`; the town
  and its files stay); his open projects lead, read from GitHub on the server and opt-in, by a small `.showcase/`
  folder in each repository (a `project.json`, a still, an optional short silent loop, or a number the site draws
  itself as a tally or as steps done); the six client cases follow as one ruled list, each keeping its page; How I
  build closes. No GIFs (their weight), and the visitor's browser never calls GitHub (the colophon's promise). The
  one rule it bends: a project's line would be approved in its own repository, not in NEW-WORDS.md, and checked by
  the site on arrival. Waiting on his pick of the name and his word on that rule. Found on the way:
  `job-application` is now `career-kit`, so Work's deny list (by name) no longer holds it and the live page lists
  it; not fixed yet.
  Second round, the same day. Asked whether to take `career-kit` off the live page, he asked "wait why take it
  off?". The only reason was the site's own older rule ("Personal application materials"); its résumé PDF and
  sources hold no phone number, address or PMP, and the site's résumé already follows it. So the draft shows it, and
  it is the rule that would change, on his word. And: "based on the current repos/projects I have, first draft a
  view for me to get a sense how it looks cool, then formalize the showcase". Shown, still a mockup: In the open as
  an album, a compact index of every open project on the left and the open leaf on the right (a phone unfolds the
  leaf under its row); each of his six current projects with its own picture in one hand, ink on paper, that moves
  once and rests (ink-arcade a film of the sword flight; briefbench a board of its 59 tips; Northstar the Dipper and
  the North Star, 3 of 8 stars inked; Stock Insight a watch line; Career Toolkit source to page; Logic Foundry
  records to rules); the four early repositories folded under it. The page was built from ten `.showcase/` folders
  by a builder, to prove that a new project needs no site code. The format is written down in
  [SHOWCASE.md](SHOWCASE.md) (version 1, not built). Waiting on his verdict on the view, the name and that rule.
  Third round, the same day. His verdict: "At a glance looks nicer, make sure a uniform format is set up for this,
  and then build it". Built, uncommitted: the format's rules as site code with tests
  (`src/features/projects/showcase.ts`), its tool and drawing hand (`tools/showcase.ts`, `tools/showcase/`), the
  `/showcase` skill, the site's committed copy of five showcases (`content/projects/snapshot.json`,
  `public/showcase/`), the live reading from GitHub (written, off until the folders are in their repositories:
  `showcaseLive`), and the page itself (the album, For clients as a ruled list, How I build); the page is named
  Projects in the nav and the footer, its address still `/work/`. A preview runs on port 3110. Found while building:
  `career-kit`'s public history holds his phone number (18 commits, October 2025 to 22 October 2026; today's files
  are clean), which is why the old rule kept `job-application` off the site. So it is out of the build and blocked
  under both names; the live site still lists it. His to decide: a one-line fix to `master`, and cleaning that
  history or making the repository private. Then the Résumé chat's split, sent on his ask ("determine which stays here and which stay at work"):
  Projects shows the things and the Résumé keeps the record. So For clients lost its Years, Role and Figure columns
  and its outcome lines: a row is the case's place in the list, its title, what runs live on its page, and its
  summary; and How I build's line lost "For five years" ("I build those systems: …"). Each case's own page keeps
  everything, and the Résumé has the six figures. Waiting on him: the words (NEW-WORDS.md, 17), putting the five
  folders in their repositories, a token for the live page, the address.
  Fourth round (2026-12-02). Told that the live page lists every public repository by itself (that is how
  `career-kit` got there), he said: "I think you should stick to the github repo that is on my github homepage, not
  every repo, and let them take a tour instead." So which projects are shown, and in what order, is his choice on
  GitHub: the repositories pinned on his profile (at most six); how each is shown stays its own `.showcase/` folder
  (one without a folder is shown plainly); nothing else is listed, "Early work" is gone, and one link leads to his
  GitHub for the tour (first under the album, alone; then, 2026-12-02, "the see all repo line, feels like it has
  its one row and feels weird": now the index's last row, on its sheet, the whole row the link). The catch, told to him: his pins that day were this site and four course
  projects of 2019 and 2020, none of the five current projects; the committed copy shows the five as if pinned, and
  pinning them is his to do. He also asked what For clients and How I build are for ("what is the meaningness for
  these sessions"). My answer: For clients is the only door to the six case pages (no other page links to them); How
  I build is a leftover of the page's days as a work pitch, a statement about him and not a project, and I would
  take it off this page. Waiting on his word on both.
  Fifth round, the same day. His answers: "All these client projects are made up, first leave them but I will
  definitely redo them and clean up": so the six cases (`content/work/*.mdx`) are not his own account; they are left
  exactly as they are until he redoes them, and nothing new is built on them. "Make it not saying for client ...
  for client feels low. Say something feels ... impressive and more entrepeneur": the section is "At scale" now (my
  pick; "In production" and "Enterprise AI" offered beside it), and the page's opening says "runs in production at
  major banks and insurers" (his résumé's own summary) where it said "inside client systems". "Remove how I build":
  removed, with its words, its drawing and the seven groups of questions the Ask answered from its lines. The page is
  now two parts: In the open, At scale. Lesson: "for clients" reads as serving; he wants the work told as his own.
  Then (2026-12-02), of the pictures: "the existing drawing looks sort of like meaningless, I guess. I don't even know
  what they means, but they're just cool"; "potentially we might do something different on the existing drawings".
  Proposed (mine, not decided): a project's `.showcase/` holds its words and its facts (`project.json`), and real
  footage where it has some; the site draws every picture from those facts, so redrawing them touches only the site.
  Nothing is changed yet.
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
- **What every page shares, second pass** (2026-12-01, his five asks in one message; built, awaiting his verdict).
  His words: the top, "the title is at the very end of the view, which is not good looking, do something to make it
  more coherent"; the header, "once it scrolls up and we see the body, we should be able to tell which tabs are we on
  right now"; the footer's scroll, "have some nicer visual effects on where we are looking at, make it nicer"; the
  painting, "still have some gaps between the sections, and the overall painting is not a very good painting and each
  section needs to reflect truly on the painting ... do some better arts"; the colophon, "why is the height so
  tall?"; and "make sure the changes is working well for all pages, and good in the future". Built: the painting goes
  into mist at its foot and the page begins there, so the title stands at the painting's foot and the opening is
  whole in the first window (the band itself is no smaller: its sky is needed for the peaks); the current page's word
  in the header is heavier with a stroke of the brush under it, Home's under his name; in the footer the whole scroll
  lies under a mist that is lifted over this page's place (not a frame, not a marker: the painting's own device);
  the colophon's words run on one line. The painting: the reaches between the places are painted
  (`engine/sets/reach.ts`: rest pavilion and walkers, boats, a hamlet, a far sail, sandbars, farmers on the
  terraces, the far landing of the crossing), the river now runs unbroken from under his mountain, the hills run on
  from the lake to the town, and old flaws are mended (Contact's water ended in ruled edges, the Résumé's terraces
  floated above their hills, a stray line stood in About's valley). My reading (mine): "coherent" at the top meant
  one picture, painting and title together, not a smaller painting; the gaps were less a lack of mountains than a
  lack of country between the places. Open: more could be done for each place's own picture (Writing's pavilion is
  small); he has not seen any of this yet.
- **The first screen opens on the words** (2026-12-02, his verdict on the second pass's top; built, and rejected
  the same day: see the next entry; none of it is in the site now). His words, with a screenshot of Home: "I already told you the beginning page doesnt look good, the text
  is too bottom, which gives a bad eye moving and positioning. I dont think it can be simply by moving it, it needs
  to be redesign". So the title at the painting's foot is rejected too: under the painting a title always sits past
  the middle of a laptop's window, because the band needs its sky for the peaks. Built: a page opens as a handscroll
  does, on its title slip, then the picture. From a tablet's width up the band's left is the paper; the page's
  opening (its title and first lines; on Home his name, the line about him, the inscription's line in English)
  stands on it at the left, high in the window (the title at 11 to 22% of its height on a laptop, about where the
  live site has it), and the painting comes out of the mist beside it, no smaller than before; Home's brush script
  stands where the paper becomes the painting, between the words and the mountain; the page's body begins at the
  painting's foot. On a phone the painting is a low band (38% of the screen, from 50%), the title right under it
  (at 40% of the screen, from 53%), and Home's brush script stands on the paper beside its line. As the page is read
  the paper at the left thins away while the band sinks, so the background is the whole painting as before, and a
  mist comes over the header so the opening's words never run under the bar's. A note's head is set from the left
  like every page's (its words keep their centred column); the 404's two ways are in its opening. Found on the way:
  under 375 px the header's first word stood on the seal (the row is drawn in a little there now); and the stills
  tool cut a short page's still short of its travel once the opening no longer added to the page's length
  (Contact, About: the tool now makes the page long for the cut). My reading (mine): the eye had to cross the whole
  painting to find where to start reading; so the words stand first, at the top left where reading starts, and the
  painting is beside them, not over them. Not changed: the painting's size and framing (a short laptop window still
  crops the tallest summit under the header, as before).
- **The previous top, its title lifted a little** (2026-12-02, his verdict on the opening above; built, awaiting his
  verdict). His words: "I just noticed the header change, it looks horrible, it nows back to stage 1. Please just
  enhance it on the previous version, do over do it" ("the header" is his word for a page's top, the painting and
  the title; stage 1 is the live site, whose title also stands high at the left with the painting beside it; "do
  over do it" I read as don't overdo it). So the opening on the words is taken out whole, and the second pass's top
  is back on every page as it was: the painting a band across the top of the window, the header on its sky, Home's
  brush script in the sky at the upper left with its line in English beside it, the painting going into mist at its
  foot, the page's title there. One change, small on purpose, for the one fault he named in that version ("the text
  is too bottom"): on a laptop (62rem wide and up, in a window 34rem tall or more) the page's opening is lifted a
  little into the painting's foot. Its first line begins in the last sixth of the painting's box, where a bank of
  the mist is gathered at the painting's lower left so that nothing painted lies under the letters; the right of
  every painting keeps its foot as it was. On his window (1512 by 777) the title's top stands at 417 px where it
  stood at 482 (54% of the window's height, from 62%) and Home's name at 417 where it stood at 498, so his name now
  stands where every page's title does; a post's centred head has its bank of mist in the middle. A tablet upright
  and a phone are exactly the previous version, and so is a window too short to hold both Home's brush script and
  his name in the painting's height (as a window shortens the script is drawn smaller, so its seal always ends
  above his name). Found on the way, and mended: as Home was scrolled, the brush script and its line in English went
  up behind the header's words half faded (on a phone the line ran straight through the places' names); it is gone
  into the sky now before its first stroke reaches them. My reading (mine): he liked the second pass's picture and
  disliked only how far down the eye had
  to go for the words; the redesign answered that by changing the picture, which was the mistake. Lesson: when he
  likes a version and names one fault in it, mend the fault inside that version; "it needs to be redesign" was how
  strongly he felt the fault, not a brief to replace what he liked. If the title is still too low for him, the one
  number is the wide `--band-flow` in `src/styles/tokens.css` (0.84 of the band's height; at 0.80 the mist begins
  to cover the town's and the ferry's foreground), and after that the band's own height (`--band-h`, its 62svh
  term), which costs the tallest peaks their sky.
- **The arrow, and the rows that lie on a sheet** (2026-12-02, his two asks, with a screenshot of "All repositories
  on GitHub →"; built, awaiting his verdict). His words: "the arrow, this is used many places, give it a better
  look"; "Both project page and writting page, have that kind of row component, not sure if they are shared, looks
  similar, if they are, I think you should slightly touch them, they are not very show up, kind of like blend into
  the background". The rows were not shared: Projects' album, its "At scale" list and the Notes list each ruled
  their own rows, straight on the page, with the painting faint behind the words. Built, chosen by eye from drawn
  candidates (six arrows, four heads; one sheet against a slip a row and against a soft veil): the arrow is one
  drawing everywhere, a fine stroke and a small solid head flicked to a point as a brush leaves the paper, as large
  as its words, turned up and out where a link leaves the site, its stroke running on a little when it is taken;
  after a way on ("All repositories on GitHub", "Read the post", "The repository", "Back to home", the Ask's "Read
  closer") the rule under the words runs on past them and ends in the head, one line. The Album's own copy of the
  old arrow and a note's typed "↗" are gone. A list is a ledger: one sheet of the lighter paper under its rows (the
  leaf's paper, its hairline and shadow), each row ruled off by a hairline drawn in from the sheet's edges, the row
  that is taken wearing one stroke of the brush at its head and a breath of azurite (one stroke, small: not the
  "bold brush bars" he disliked). On Projects the album's index stands on its sheet beside the open leaf (on a phone
  the whole album is the sheet, the open leaf unfolded on it), and "At scale" is a second sheet; the Journal's list
  is one. My reading (mine): "slightly touch" meant keep the rows as rows and lift them off the painting, not
  redesign them into cards; a slip a row would have been the generic card list. Found on the way: with "Projects"
  and "Journal" in the nav the header's row no longer fitted on phones ("About" stood on the seal at 332 to 356 px
  and at 375 to 380 px, and on his name from 421 to 476 px); the row now gives way by itself whatever the places
  are called (AGENTS.md), and a check walks the widths.
  His verdict on the arrow, the same day: "All arrows (right arrow I see mainly), I really dont think it is a nice
  design, help me think of something better along all the pages." (Nothing said of the rows.) Why it failed (mine):
  both arrows so far were one idea, a long fine line with a small head: a diagram's leader line beside brush-cut
  titles, and under a link's words a dimension line; and my candidates had differed only in the head. Offered, as
  pictures cut from the real pages with each drawn in: 1, the ring (a compact arrow in the weight of the letters, in
  a small round button at a row's end or after a way on's words, the ring filling with ink when taken; bare in a
  button); 2, plain and compact (that arrow alone, as Anthropic and OpenAI draw theirs); 3, no arrows (rows carry
  none, a way on's words stand on the header's stroke of the brush, only a link that leaves the site keeps a small
  mark). Tried and dropped before showing: a brush-written arrow (the rejected arrow, fuller), a one-barbed written
  stroke (reads as a stroke of a character), a flick alone (a swoosh), a wedge (a play button), a carved stone (an
  app icon), stepping stones (a "more" menu), a ring brushed in one turn (a reload sign when small). In every
  direction a link that leaves the site turns its arrow up and out, and the rule no longer runs into a head. My
  pick: the ring. Waiting on his; nothing built.
  His word on those three: "it is a bit better but still weird". My reading (mine): seen as whole windows and not as
  close-ups, the rings were buttons pasted on the page (six pale circles down "At scale"), and in all three a shafted
  arrow, or one turned up and out, still drew the eye; he wants the mark to stop being a design. Built, live on the
  preview (awaiting his verdict): no arrow, but a small chevron, the mark every list on a phone and every "Learn more"
  already uses, cut as the titles' face is (two flicks that meet in a point, pressed where they meet, thinning as they
  leave), as tall as the capitals beside it; one mark, the same whether the link leaves the site or not (`arrow--out` is
  left harmless); taken, it moves on a little. A way on is its words on the site's own fine underline (1 px, taking the
  ink when taken) and the mark after them, held to the last word by a no-break space; the 1.5 px rule under a way on is
  gone (a heavy hand beside the hairlines). A row that leads somewhere carries the mark at its end (At scale, Contact,
  the album's last row, Home's games). Shared files only (`Arrow`, `Way`, `prose.css`); a page sizes the mark by a
  font-size. Checked on every page from 320 px, under the pointer, focused, still, in forced colours and in print. If
  this is still "weird", the next question for him is which: the mark, the underline, or having anything at a row's end
  at all.
- **The Résumé is his own résumé, and the record** (2026-12-01, his asks). He found it overlapping Work/Projects and
  "kind of flat, good for reading but not cool and eye catching. Keep it good for reading". The split, sent to the
  Projects chat: Projects shows the things, the Résumé keeps the record (see Projects, above). Built: under the
  letterhead his record drawn as terraced fields (`features/resume/Terraces.tsx`: a terrace a role, rising along
  the years, a furrow a highlight, the study a stream at the foot, a full mark each award, jade where he stands now;
  in the Projects pictures' hand, drawn from resume.json); the results in his lines inked in the painting's face.
  "Looks good". Then: "each section can feel more clear, also use my career kit resume, why you create one
  yourself?" (the site's copy had drifted: a fuller wording, a Nascent internship, a longer summary, award and
  certificate years). Now: resume.json is career-kit's résumé word for word (CONTENT.md), in its order (Summary,
  Technical Skills, Experience with each employer once and its roles under it, Education, Certifications), each
  section a ruled block with its name in the rail in the ink face. Then: "I click view pdf and it is still your version, just link it to my career kit". Told
  why not straight away (the link names a public repository whose history holds his phone number, and the PDF's
  header names his city), he said: "I will update the career kit resume, right now just link it". So the button
  opens his career-kit PDF on GitHub, and /resume.pdf forwards there for now (a 307).

## How he works

- Judge beauty yourself; he speaks in feelings, not specs. Treat his whole reaction to the site, not a list of fixes.
- Do not carry old-round principles forward as rules; earlier runs failed by anchoring on stale rules.
- Show a running preview before anything ships; commit only on his yes; never push to `master`.
- Wants runs to go on without pausing at each step, with content from him supplied after the build.
- Spend limit: keep multi-agent fan-outs small; ask before large ones.
