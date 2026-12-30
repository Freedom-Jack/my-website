# Design direction: what Jack has decided

His taste and the decisions he has made, so a new session (any tool) does not ask again or repeat what he turned
down. Hard rules, performance and how the site is built live in [AGENTS.md](../AGENTS.md). Only the painting and the
hard rules are fixed; everything here is open to change when he says otherwise.

When he decides something new, write it in its place below as it now stands: no dates, no quotes, no history of
rounds (git keeps those). What the site does today that this file does not name is a past build's choice, not his,
and open.

## Fixed

- One giant Chinese ink handscroll is the theme of the whole site; moving between pages travels along it.
- It is real ink painting: never recoloured or themed.

## How he judges

- He speaks in feelings, not specs. Take his reaction as a whole, not as a list of fixes, and don't follow his words
  line by line: lead the art, be creative, and judge beauty yourself.
- In his words, "the header" can mean a page's whole top (the painting and the title), a "section" of the painting is
  a place on the scroll, and "session" is often "section".
- When he likes a version and names one fault in it, mend that fault inside that version. However strongly he puts
  it, a fault named is not a brief to replace what he liked.
- When he names an idea, build that idea.
- Everything on a page says something about him or about the page. A component that means nothing fails, however
  fancy.
- Draw in the painting, with its own pictures, figures and kit. An object in another idiom set beside the painting
  fails, however well drawn.
- Personal means his life outside work. The site is not all about work.
- A known shape done well beats a new one: a blog, a list and a menu are solved problems, and the originality goes in
  the details. For reading pages and menus his references are Anthropic's and OpenAI's news and article pages.
- Change what the eye sees. New measures inside the same layout don't show to him; measure before saying something
  is thinner, larger or the same.
- Earlier rounds' choices are not principles; don't carry them forward as rules.

## What he dislikes

- **On the painting:** lettering beyond Home's small inscription, his name, his photograph; birds, cherry blossom and
  petals; colour themes; gaps between the places; a place out of the nav's order; a place drawn larger, heavier or in
  another hand than the rest; the painting washed out white behind the text (the faint background he asked for is the
  exception, kept quiet enough to read on).
- **The painting and the page:** the painting staying on top while the page is read (a tall band, a ribbon under the
  header); the painting as the background from the very top (sheets of paper lying on it); a page's title low in the
  first window, at its bottom edge or so far down that the eye travels to find where to start reading; a page that
  opens on its words high at the left with the painting beside them; a first window of the picture and the page's
  name alone, with nothing of the page under them (the place filling the window, its name as a chapter's heading or a
  title card); an opening that moves for show (the painting unrolling as the page lands, a scroll that zooms the
  painting or blurs or lifts the title).
- **The look:** a "webinar" look; a site that is all about work; bold brush bars; anything cheap or generic (topic
  chips, grids of covers, slide carousels, 4:5 cards); components that say nothing about him (a sheet of paper to
  paint on, his hobbies as carved seals).
- **Home's showpiece:** a globe of where he has been, the weather on the mountain, a painting that paints itself,
  hidden figures, his GitHub year as a ridge, a timber bracket set naming his work.
- **Lists and reading:** numbered rows; rows lying straight on the painted page, blending into it; a filter (over a
  list, one that makes the page longer when it opens, and on the Journal at all); words that move under the eye while
  they are read; text unrolled sideways; a column off-centre beside a rail; a reading column that reads thin and
  sparse.
- **Pages:** links on to other pages at a page's end; a page of a few things stacked down the window with empty paper
  between them; not being able to tell which page he is on once the page is read.
- **The arrow:** two fine arrows with shafts (a hairline with an open chevron; a fine line with a small flicked head, a
  link's rule running into it). Of three directions shown as pictures (an arrow in a ring, a plain compact arrow,
  links with no arrow), none was quite right.
- **The footer:** one that repeats the header; a roller at the window's edge; a last screen of the painting; a square
  frame for "you are here"; two extra rollers on its scroll; a press that lands at the top of the next page; its
  painting differing from the top's; a tall colophon.
- **Names:** Work (for Projects), Writing (he wanted a more elegant word) and Notes (for the Journal), Playing (for
  Games), For clients (it reads as serving).

## Decided

### Type

Pages are set in the "Ink" pairing: Shippori Mincho B1 500 (`--font-ink`) for lettering, Hanken Grotesk
(`--font-text`) for reading text. Reading text and lettering are two separate jobs for him. Newsreader, Geist and
Geist Mono were turned down.

### The painting

- The places go in the nav's order, left to right, each a picture of its page and the whole one painting in one hand
  (AGENTS.md lists them).
- Every place's mountains are in Home's ink and azurite; its figures are small, pale and fine.
- The country between the places is painted: life between them, never a gap.
- About is his house on the river's first reach, drawn with the town's own kit at the town's scale.
- Nothing large on the painting. What belongs in the sky is what a real ink painting carries: a small calligraphic
  inscription with a seal, on Home only (running script, the opening of Su Shi's "Ding Feng Bo"). Other pages' skies
  are bare.

### A page's top, and as it is read

- The painting is a band across the top of the window, the header on its sky. It goes into mist at its foot and the
  page's title stands there, one picture with it, and under the title the first window already shows the page itself
  (the top of its first block, lined up with the title). That glimpse of the page is what makes the opening rich and
  meaningful. Mend the opening inside this version, never by redesigning the top; the title must not sit so low that
  the eye has to travel to find where to start reading.
- As the page is read the painting must not stay on top. It sinks into the paper and lies faint behind the page,
  sliding sideways as the page scrolls: his own idea, kept quiet enough that nothing written blends into it.

### The header and the footer

- The header is the navigation, and once the page is read it still says which page this is.
- Ask the painting lives in the header bar, like a Mac search field (Cmd/Ctrl-K or "/"), and opens as a floating
  panel.
- A page stands alone: no "next page" or "more about" links in its body or in the painting. One exception, his: Home's
  Games, whose games lead to Contact.
- The footer is the whole scroll in miniature, made to look like a real handscroll (mount, stave, roll), open at this
  page's place on its own two rollers, which thicken and thin with what is wound on them. Where you are on it is
  obvious and beautiful, never a frame or a plain marker. A press on a place keeps the reader at the footer. Its
  painting is the top's: the same cut, the strip a low-density copy.
- The footer's place names are links. He has not said whether that sits with "the header is the navigation": ask him
  before removing them or keeping them for good.

### Home

- His personal page, not a hiring page: his name, a few words about his life, the showpiece and his games. No title
  byline, no work pitch, no personal or sensitive lines, at most two strong components. Home borrows no other page's
  picture.
- The showpiece must mean something, be fancy and belong to the painting. It is the sword flight: a small cultivator
  on a flying sword, out of the xianxia novels he reads, flown over Home's own painting, up the realms to a heavenly
  tribulation and ascension. He likes the xianxia theme and wants the game more fun; show him ideas for it before
  building one.
- Games: the games he plays with others (mobile and social) each lead to Contact, the address carrying
  `?game=<slug>`; no email. Under them a few recent console games, named only and kept by hand. No gamer tags, no
  Steam or PS5 links.
- A game's picture is its publisher's original art, not a later update's, with the game's name on it: Chinese for the
  Chinese games, English for the rest. It stands for the game (its cast or its hero; not a crossover banner, a dark
  scene or a masked face), sits nicely in the page and its theme, and is never a grid or row of covers.
- Now's Building and Exploring are off Home for now; Now's lead line is on About.

### About

Everything personal lives on About, which also shows his title line.

### Projects

- Named Projects (at `/work/`). Projects shows his things and the Résumé keeps the record, so nothing on Projects
  repeats the Résumé's years, roles or figures.
- His open projects are an album: an index of them, the open one's leaf beside it. Which are shown, and in what order,
  is his choice on GitHub: the repositories pinned on his profile, at most six. Each shows itself through its own
  `.showcase/` folder, in one format for all ([SHOWCASE.md](SHOWCASE.md)), so a project changes on the page without
  the site's code changing. Nothing else is listed; one link to his GitHub lets visitors take the tour, part of the
  list and not a line on its own.
- A project's picture should mean something, not only look cool.
- The six cases, as one list, each keeping its own page; that list is the only way to their pages. They are not his
  own account: leave them exactly as they are
  until he redoes them, and build nothing new on them. Tell the work as his own, impressive, at scale and
  entrepreneurial, never as serving clients. No "How I build".

### Journal

- The Journal (at `/writing/`) holds posts: his dated writing of any kind and length (articles, thoughts, stories,
  experiences, short posts as for X and LinkedIn, personal blog posts), not only about development.
- A post is the same on the Journal and on LinkedIn. `/post` drafts it from his commits or his own words, he approves
  each draft, and he posts on LinkedIn himself. He never makes a commit for a post: `/post` does.
- The list: one featured post, with its line; then every post as a compact row, its title alone (no line under it)
  with its properties in columns. No filter. The order is a dropdown drawn like Anthropic's header menus (a pill inked
  while open, a rounded sheet of choices under it).
- A post's page is one easy, unified reading place, after Anthropic's and OpenAI's: the head and the words centred,
  no line under the title, the column as wide and full as theirs (OpenAI's is about 676 px, some 75 characters a line)
  and never thin or sparse, and a few useful facts about the post where it has them (never a line forced in).

### Résumé

- His own résumé, word for word from his `career-kit`, in its order: never a version of your own
  ([CONTENT.md](../CONTENT.md)). Its PDF is his career-kit PDF (AGENTS.md, hard rules).
- Good for reading, and eye-catching: his record drawn as terraced fields under the letterhead
  (`src/features/resume/Terraces.tsx`: a terrace for each role, rising along the years; a furrow for each highlight;
  his study a stream at the foot; a full mark for each award; jade where he stands now), the results in his lines
  inked in the painting's face, and each section clear.

### Contact

- The email is the way to reach him: no form, no message box, nothing forwarded to his phone.
- Subtle suits this page, but not empty: one sheet, the invitation at its left, and at its right every way to reach
  him as ruled rows, the whole row the link (Email with Copy, LinkedIn, GitHub, the résumé's PDF).
- The invitation is a neutral message to anyone, not one about AI.

### Lists

A list's rows stand clear of the painting behind them, never blending into it, and stay rows, not cards (the ledger,
AGENTS.md).
