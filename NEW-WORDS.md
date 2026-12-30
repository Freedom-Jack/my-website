# New words waiting for your approval

Everything in sections 1 to 8 is on the site now, written for you, in your voice. Each line is yours to keep, change
or delete. Say which, and the line in its file changes; nothing else does.

**new** marks words written or changed in the redesign. Lines without it were on this list before and still wait.
In the files, the words are marked `NEW WORDS (for Jack)` or `DRAFT`.

## 1. Every page: Ask the painting (`content/pages/ask-door.ts`, `content/pages/ask.ts`)

It is no longer a section on Home. It is a door in the header ("Ask") and a line in the tail, and it opens a sheet
under the painting. It answers in three steps and says which one answered: a filed question gets your line at once,
with no model; anything else is searched by word and shown as places, not as your answer; a model reads the
question only when the visitor asks for that. An answer is never written by me or by a model: it is a line of your
own words.

The door and the tail:

- `label` (`ask-door.ts`): Ask the painting
- **new** `door` (`ask-door.ts`): Ask
- **new** `invite`: Ask the painting about my work, for example:
- `tailTry` (the tail's example, one of the three below): What are you working on right now?

The sheet:

- `placeholder`: What did you build for insurers?
- `go`: Ask
- **new** `close`: Close
- **new** `hint`: Ask about my work. An answer is always one of my own lines from these pages, and nothing you type
  is sent anywhere.
- `tryLabel`: Try
- `tries` (the three examples): **new** "Have you built a chatbot?" · "What are you working on right now?" · "Where
  did you study?"

The trace (`trace`), where {braces} are the run's real numbers:

- **new** `title`: How it was found
- **new** `words`: These pages: {n} lines, {kb} KB
- **new** `filed`: A filed question: no model needed
- **new** `lexical`: Searched by word, no model: {n} passages in {ms} ms
- **new** `loading`: Fetching a sentence-embedding model from this site: {got} of {total} MB
- **new** `loaded`: A sentence-embedding model: {total} MB, now in your browser
- `read`: Your words: {n} tokens
- `embed`: Turned into {dim} numbers in {ms} ms
- `guard`: A private matter: nothing searched
- `search`: Measured against {n} lines of this site
- **new** `closest`: The closest scored {score}; the floor is {floor}
- `travel`: The painting travels to {place}

The answers (`result`):

- `answerNote`: My own words, found by the model, not written by it.
- **new** `filedNote`: My own words. This question was filed under them ahead of time.
- `from`: From
- `private`: I keep that off this site. Ask me about the work instead.
- `unknown`: Nothing in my words is close enough ({score}, under {floor}), and I would rather not guess.
- `unknownMore`: The work pages hold the detail; or write to me. _(the words are the same; "The work pages" and
  "write to me" are now links)_
- **new** `nearest`: The nearest places
- **new** `places`: Where your words appear
- **new** `closer`: Read closer
- **new** `closerCost`: These are places, not an answer. For one, a small model reads your question in your own
  browser: about 38 MB from this site, the first time.
- **new** `error`: The model could not run in this browser. The places above need no model.
- **new** `failed`: These pages did not load. Try again.

Moved here from Work's search box, unchanged: `trace.count` "{n} close matches", `trace.one` "1 close match",
`trace.none` "No close match", `result.none` "No close match in these pages."

## 2. Home (`content/pages/home.ts`)

- `first.title` (the line under your name, in the painting): Lead AI/ML Architect, CGI AI Center of Excellence.
  _(the city is gone from it, 2026-12-01: no page names where you live)_

Nothing else on Home is new: its words are the ones on the live site, set in a new layout. The section about your
current role prints the résumé's own lines.

## 3. Work and the project pages (`content/pages/work.ts`, `content/pages/case.ts`)

- **new** `work.ts` `index.more` (the way from each of the two large entries to its page): The case
- **new** `work.ts` `diagram.steps` (the fold under every drawing; the words were in the code before): Read as steps
- `case.ts` `basis.internal`: internal figure
- `case.ts` `nda`: Under NDA: the figures here come from my own record of the work.

## 4. Under the hood (`content/pages/work-craft.ts`, `content/craft/hood.ts`)

The three live pieces now stand on their project pages, not on Work: "Constrain the output" on the agent's, "How
good is the search?" on the insurance assistant's, "Where the words came from" on the data operations'. Writing
lists the three with their first lines.

- `work-craft.ts` `hood.open`: about {kb} KB of data, fetched as you reach it
- `work-craft.ts` `hood.failed`: It did not load. Reload the page to try again.

Where the words came from (`hood.ts` `lineage`):

- `tie`: At CGI I built a lineage tool that documents where data came from; this is that record for the words of
  this site.
- `result`: {files} content files fed {passages} passages; the search, the vocabulary and the eval were all built
  from them at {commit}.
- `listFold`: Read the record as a list

Constrain the output (`hood.ts` `mask`):

- `tie`: The agent for a proprietary language keeps every output inside an EBNF grammar; this is that constraint on
  a case record, one token at a time.
- `result`: At this step the highest-scored token, {top}, is blocked; of {v} tokens {n} are legal, and {a} and {b}
  lead.
- `what`: The vocabulary is real (byte-pair tokens learned from these pages at build); the scores are counts of
  which token follows which in these pages, not a neural model. **new** Left to those counts the record would come
  out valid and untrue, so each step takes this case’s own next token and shows what the grammar would have allowed.
  _(the new sentence ends here)_ The mask is the part that carries over: it lets through only what keeps the record
  valid.
- **new** `strip`: The five highest-scored tokens at this step, the five best legal ones, and the record’s own next
  token _(the last clause is new)_
- **new** `next`: Take the next token _(it was "Take the best legal token")_
- **new** `own`: the record’s next token _(read by screen readers only)_
- `pause`: Pause
- `resume`: Go on

How good is the search? (`hood.ts` `eval`):

- **new** `tie`: The insurance assistant answered from retrieved passages, so retrieval had to be measured; this is
  the same measure for this site’s own search. _(it ended "for the search above")_
- `result`: On {n} questions the search returns the right passage first {at1} and in the top three {at3}.
- `author`: The questions were written by the site’s author, not Jack; Jack’s own held-out set replaces them.
  Nothing in the search was tuned on them: BM25’s defaults, a stop list and a score floor fixed beforehand.
- `every`: Every question and its result
- `running`: Running the {n} questions in your browser…
- `ran`: Run just now, in your browser: {n} questions in {ms} ms.
- `dots`: The questions, one mark each _(read by screen readers only)_
- `first`: right passage first
- `third`: in the top three
- `miss`: missed

The pieces' other small labels in `hood.ts` ("The record so far", "Inside", "legal", "blocked", "Start again", "The
grammar", the table's column names and the like) are the live site's, unchanged, and were never on this list.

## 5. Writing (`content/pages/writing.ts`)

- `read`: Read the note (now under a long note on Writing)
- `from`: From the note (gone with the comparison; `from` is now "From", in section 15)

## 6. Résumé (`content/pages/resume.ts`)

- **new** `title` (the place's name in the painting; the nav's own word): Résumé
- **new** `gpa` (the words were in the code before): GPA {score}

## 7. Contact (`content/pages/contact.ts`)

- **new** `intro` (2026-12-02, at your word: "just a netural message", not only about AI): Work, an idea, a question,
  or just to say hello: I’m always glad to hear from you. _(it was: I’m always glad to hear about collaborations on
  production AI, and invitations to speak or write about agents, retrieval, and AI architecture.)_
- **new** search description (`meta.description`): Write to Qijin (Jack) Xu about work, an idea, a question, or just
  to say hello: qxjack@gmail.com, LinkedIn, GitHub and his résumé.
- `response`: I read everything and answer within a week.
- `ways`, the names of the rows that list every way to reach you: Email · LinkedIn · GitHub · Résumé. Each row shows
  the address itself (the email, your name on LinkedIn, your GitHub handle), and the résumé's row the Résumé's own
  "View résumé (PDF)".
- **new** `copy.label`: Copy _(was "Copy email": it now stands in the email's own row)_
- _(gone, 2026-12-01: "Bio" and the third-person line under it; the line under the title with your city, time zone
  and the hour there, at your word to keep where you live off every page)_

## 8. The tail of every page (`content/site.ts`)

- **new** `tail.colophon`: Words on paper and one painting, drawn by code. No analytics, nothing fetched from a
  third party, and nothing you type is sent anywhere. _(it said "drawn by code in your browser"; on phones and
  tablets the painting is now a picture cut ahead)_
- **new** `tail.names`: The whole scroll _(not seen: the name a screen reader gives the footer's miniature of the
  scroll; the old one, "All pages", is retired below)_

## 9. Not shown to anyone, but written by me and yours to read

`src/features/ask/questions.ts` files each line of the site under the questions it answers: 207 questions over 77
lines, such as "Where did you study?" for the "York University" line. The build adds "Do you know X?" and "Have you
used X?" for each thing your skills and stack lines name. A visitor's question is measured against these, and the
answer shown is always your own line. A question about pay, age, family, faith, politics, health, a phone number or
a home address is not searched at all (the `private` line above). This file did not change in the redesign.

The link-preview cards (what a shared link shows) each carry a sentence for people who cannot see them, put
together in `tools/build-og.ts`: "Work · Qijin Xu: the page's title inscribed in the sky of an ink-wash painting of
a river town at its arched bridge." The five scenes are named: Home "blue peaks above a sea of mist in the morning
light", Work "a river town at its arched bridge", Writing "a still lake with a small pavilion under a pine", Résumé
"terraced fields stepping down to the river", Contact "a ferry at the jetty on open water". A project's card says
"a project by Qijin Xu", a note's "a note by Qijin Xu".

How well the model step answers was measured in the browser on 2026-11-15, on questions I wrote after filing, in
other words, and has not been measured again since: of 39 fair questions 33 were answered with the right line, 1
arguably, 5 were turned away; of 50 it cannot answer, 49 were turned away and 1 ("are you looking for a job") was
shown your contact line.

## 10. Gone, with the things they belonged to

- **The held scroll** is removed, and its seven words with it (`content/site.ts` `scroll`): "Open the scroll",
  "Close", "The scroll", "Hold the painting: drag it, use the arrow keys, or choose a place. Esc closes it.",
  "level", "high", "deep". Nothing prints "DRAFT · " any more.
- **Home's Ask section** is removed. Gone with it: `tag` "A language model, in your browser", `result.back` "Bring
  the painting back", the earlier `hint` (the one that named the 38 MB model), the earlier `trace.title` "What the
  model did", the earlier `trace.loading` and `trace.loaded` ("the model"), and the earlier `result.error`, which
  pointed at the Work page's search.
- **Work's search box** is removed, and its words are deleted from `content/pages/work-craft.ts`: the label "Search
  these pages", the placeholder "lineage, 99.9%, EBNF, hockey", "Search", the status lines about the index, the
  keyboard hint, "show the place", "hide the place", "matched". Four of its lines moved into Ask (section 1).
- **Work's "Under the hood" block** is removed (the pieces are on the project pages). Its link words `hood.caseLink`
  "the case" became Work's `index.more` "The case".
- **The table in "In the open"** is now a plain list. Its labels are deleted (`content/pages/work.ts` `open`):
  "Featured", "Recent", "Early public repositories", "Year", "Repository", "What it is", "Updated".
- **The Résumé's one-sentence summary for the page before it** (`line`: "Five roles since 2019, two CGI Impact
  Awards and two cloud certifications: on one page, as a PDF and as JSON.") is deleted; nothing printed it.
- **Home's first-screen action** "See the work" is no longer shown: the way on is the next place's name, inscribed
  in the painting. The words are gone from `content/pages/home.ts`.

Retired on 2026-11-20 (Home is now only who you are and Now; these were yours and approved, and are kept here in
case you want them back):

- the first screen's counted proof: "About 90% of questions resolved without a person, for **50,000+** users of an
  insurance support assistant." with "2023 to 2024 · the case"
- "What I work on": Assistants that answer from your own knowledge · Agents for code nobody documented ("An agent
  that documents legacy code in a proprietary language and pulls out its business rules, projected to cut manual work
  by **50%**.") · Data platforms AI can stand on ("**99.9%** uptime on Canada’s largest auto-insurance policy-history
  database, 2 TB on SQL Server.") · "All six projects →"
- "Say hello": "For collaborations on production AI, or an invitation to speak or write about agents and retrieval,
  email me at qxjack@gmail.com. I’m also on LinkedIn and GitHub."
- every way on at a page's end: "Downstream", "All six projects →" on a case, "More about Qijin" on a note; the
  footer's "Ask the painting about my work, for example:" and its map's "All pages"

## 11. Still yours to supply

- The 20 evaluation questions behind "How good is the search?" (`content/craft/eval.ts`; the piece is on the
  insurance assistant's page) were written by the site's author, not by you. Your own held-out set replaces them.
  Today the search finds the right passage first on half of them and in the top three on 85 %: the page says so,
  and runs the 20 again in the reader's browser.

## 12. Facts and decisions that need your word

- Home's new section about your current role prints the résumé's lines, so "TD Bank’s compliance SBU" is now on
  Home as well as on the Résumé and in `/llms.txt`. RBC is named on the Résumé, on the data-operations project page
  and in `/llms.txt`, as before.
- "Constrain the output", on the agent's project page, used to pick its own tokens, and stepped to the end it wrote
  `"status": "shipped"` and a nonsense figure on a project that is in progress. It now writes that project's own
  record (`"status": "in progress"`, "Projected 50%") and shows what the grammar would have allowed at each step.
  The words that say so are in section 4.
- Two first lines were written for the project page and are now also read on Writing: the mask's "on a case record"
  and the eval's "this site’s own search".
- "Where the words came from" names the search's node "Ask the painting" (it was "Search these pages").
- In Ask, once the 38 MB model is in the browser, a typed question is read by it straight away, without "Read
  closer" being pressed again.
- The painting: the terraces (Résumé) carry two trees in pink blossom, and the ferry scene (Contact) has two far
  birds. Both are on your list of dislikes.
- The painting: the framing willow boughs over Work and Writing are switched off (`boughs` in
  `src/features/landscape/elements.ts`), because a bough that framed one first screen would hang in the middle of
  the band's sky.

## 13. Second round (2026-11-20): the inscriptions, About, and what moved

**The painting's inscription** (`content/inscriptions.ts`; the calligraphy is drawn as artwork in
`public/inscriptions/home.svg`, never typed as text). One line, on Home only: the opening of Su Shi's "Ding Feng Bo"
(Calming the Waves), 1082, your choice. The English beside it is my own translation and waits for your yes.

- read aloud (pinyin): mò tīng chuān lín dǎ yè shēng, hé fáng yín xiào qiě xú xíng
- **new** English on the page: Never mind the rain beating through the leaves. Why not sing out, and walk on slowly?
- **new** the credit under it: Su Shi, 1082
- **new** the artwork's text alternative: Chinese calligraphy, with a red seal (followed by the pinyin)

**About** (`content/pages/about.ts`; your own paragraphs are still `home.ts` `about`, unchanged):

- **new** the nav's word: About
- **new** search title: Qijin (Jack) Xu · About
- **new** search description: About Qijin (Jack) Xu, Lead AI/ML Architect at CGI: what he builds, why he is
  optimistic about AI, and what he does away from the keyboard.
- **new** the facts' heading and labels: In brief · Goes by · Studied · Awards · Certified _("Based in" is gone with
  the city, 2026-12-01)_
- Preview only, never on the site: "Waiting for your words" and its three lines, where your own facts will stand.

**Home** now shows only: your name, the title line, "I design and ship production AI…", and Now (its lead is your sentence "Right now I’m leading an agent…"; then Building, Exploring and Off-hours, the line
that was held back before). Nothing new was written.

(Since then Home has become your personal page, with the sword flight: section 14.)

**No longer shown anywhere**: see section 10, "Retired on 2026-11-20".

**Still yours to supply**: the 5 to 10 things about yourself you are happy to publish (places you have been,
interests, a line or two). They go on About and can replace or join Home's "Now".

## 14. Home as your personal page, and the sword flight (2026-11-26)

Your word on the bracket set: "not fit with my chinese painting theme at all", and Home "needs to be about me from a
personal website perspective, right now still looks like a site for attracting hiring. Need something interesting
and non-work related". The bracket set is gone, and so are Home's work lines: the title byline, "I design and ship
production AI…", and "Right now I'm leading an agent…" (About still shows the title line; the work is on Work).

**Home now shows:** your name with the seal; the opening below; the sword flight; and Now, led by your own About line
"I also build for myself. If a tool can make my own work easier, I usually end up building it.", then Building and
Exploring (Off-hours is in the opening now).

- **new** the opening, under your name (`first.me`): I build AI for a living. The rest of the time I'm on a
  basketball court, in a game, or deep in a long xianxia novel. (2026-12-01: "I live in Toronto" is gone, at your
  word to take the personal, sensitive lines off Home; since the same day no page names your city at all.)
- **new** the search description (`meta.description`): Qijin (Jack) Xu builds AI for a living. The rest of the time:
  basketball, games, and a long xianxia novel.

**Games** (`games`, 2026-12-01): Home's second part, one leaf across the page, opening on the ferry at Contact's
crossing. Your list and your words: the games you play with others link to Contact ("No emails, just sort of link
to the contact page"), and the console games are named without their console. It was first called "Playing"
("Playing sounds weird"). Building and Exploring are off Home for now, at your word, and so is the line that led
them ("I also build for myself…", still on About); they wait in `now.held`.

- **new** `title`: Games, with the month beside it (December 2026)
- **new** `line`: The ones I play with others are all on China's servers. If you play one too, come find me.
- **new** the games, each a line that leads to Contact: Arknights · Wuthering Waves · Azur Promilia, and on each
  `go`: Play together
- **new** `lately`: Lately on console, then: Grand Theft Auto VI · Black Myth: Wukong · Phantom Blade Zero ·
  Brotato · Monster Hunter: World

**The sword flight** (`flight`): Home's own painting, your peak and the sea of cloud and the valley east of it (the
band's own pictures), and on it a small cultivator on a flying sword, drawn as the painting draws its people, for a
visitor to fly. With a mouse it follows the pointer; on a phone "Fly" hands the picture to the finger and "Land" gives
the page back. Motes of light float among the peaks: each one gathered fills the realm's line, and a full line breaks
through to the next realm. After Nascent Soul comes the heavenly tribulation (the sky darkens, ink lightning falls
three times), then the cultivator rises out of the picture: "Ascended."

- **new** `caption`: In the xianxia novels I read, cultivators fly on their swords between peaks like these. Take one
  up: gather the light to break through.
- **new** the hint: Move over the painting to fly. (on a phone: Tap Fly, then steer with a finger.)
- **new** the buttons: Fly · Land · Fly again
- **new** the realms, the genre's own names in English: Qi Refining · Foundation Establishment · Golden Core · Nascent
  Soul; then Heavenly Tribulation, and Ascended.
- **new** `label` (read to a screen reader, never shown): Home's painting, its peaks in a sea of cloud, and a small
  cultivator on a flying sword who follows the pointer

## 15. Writing: short notes, and the same note on LinkedIn (2026-11-26)

Writing is now your notes, newest first, each read whole on the page, numbered like a series; each has a card for
LinkedIn made from the note itself. The words around the notes (`content/pages/writing.ts`):

- **new** `series.no`: No. (the number on Writing and on every card: "No. 4 · November 26, 2026")
- **new** `from`: From (the work a note came from: "From briefbench")
- **new** `discuss`: Discussed on LinkedIn (under a note, once it is posted there)
- **new** `earlier`: Earlier notes (the list past the newest six)
- **new** `linkedin.comment`: On my site, with the others: {url} (the first comment under a note on LinkedIn)
- **new** `/llms.txt` says Writing holds "short notes from his work, numbered, newest first" and lists them (not shown
  on a page)

Two notes are drafts, shown in the preview only, written from your commits so you can judge the format with real
ones. Keep, change or drop each; nothing goes live or to LinkedIn without your yes:

- `content/writing/i-tried-to-test-the-prompting-tips-people-post.mdx` (from briefbench: the 59 tips, none adopted,
  the 87% of tokens; its figure is the 59 marks)
- `content/writing/one-painting-one-cut.mdx` (from this site: the footer and the top that stopped matching, and the
  fix)

## 16. Writing: one note featured, every note in a list with a filter beside it, one reading page (2026-12-01)

The sideways scroll is gone ("still look bad"). Writing now features one note at its head (its plate, a mounted
sheet with its picture or its closing line and its seals, beside its title and line), then lists every note in
compact rows, each with its properties in columns (type, topic, project, reading time, date: no numbers), with the
filter in a column at the side ("filter should be on the side and be more selections"). Every note opens on one
centred reading page, the same for all. Each note still ends signed and sealed (your seal and one carved from each
commit's hash), and LinkedIn still takes it as five slides. The words around the notes (`content/pages/writing.ts`),
all new or changed and all waiting for your yes:

- **changed** `intro` (under "Writing", in your voice): Short notes I write after the work, the way scholars once
  wrote **colophons** after a painting. Each one is sealed with the commits it came from. (was: "Notes on building AI
  systems that work outside the demo.", which stays as the page's search description and the feed's)
- **new** `featured`: Featured (over the note at the head); `read`: Read the note (the way to it)
- **new** `list`: All notes (the list's heading); {total} notes, {n} of {total} notes (how many it shows); No note
  matches.; the order (a dropdown): Sort, Newest first, Oldest first, Shortest first, Longest first; the columns:
  Title, Type, Topic, Project, Read, Date
- **new** in `list`: Finding the notes… (while every note is on its way), Show {n} more ("Show 8 more", under the
  list), and for a reader without a script: Newer notes, Older notes (between the list's numbered pages), More notes
  (read out), Page {n} (a numbered page's title: "Writing · Page 2")
- **new** `filter`: Filter (its name), Filters (the phone's button), Clear all, Search the notes, and what it chooses
  by: Topic, Type, Project, Includes, Reading time, Year; All (a property with nothing chosen: "Topic · All"), Find…
  (a long property's own search), Done (the phone's sheet)
- **changed** the page's name: Notes (was Writing), in the header, the footer's scroll, the page's title ("Qijin
  (Jack) Xu · Notes") and the feed's ("Qijin Xu · Notes"); its address stays /writing/
- **changed** `intro` again: Written after the work, the way scholars once wrote **colophons** after a painting. Each
  one is sealed with the commits it came from. (was "Short notes I write after the work, …": the page's name says
  "notes" now)
- **new** `topics` (what a note is about): Agents, Evaluation, This site
- **new** `kinds` (what kind of note it is): Explainer, Experiment, Fix
- **new** `includes` (what a note carries besides its words, found in the note itself): A chart, A picture, A table,
  A quotation, Code, Commits
- **new** `lengths` (reading time, in bands): 1 min, 2–3 min, 4–7 min, 8 min or more
- **new** `minutes`: {n} min read (in a note's byline and on the featured note); `min`: {n} min (in the list)
- **new** `facts`: About this note (beside a note, or after it on a phone), and its lines: Published, Type, Topic,
  Length ("340 words · 2 min": {n} words), Project, Commits, Changes ("5 files · +211 −15"), Discussed (LinkedIn ↗,
  once a note is posted there); `contents`: On this page (a note's sections, when it has two or more)
- **changed** `from`: from (lower case: "from briefbench ca6fcf5..8aff6b6", on the link preview)
- **new** `after`: after the work, (under your name at a note's end: "after the work, November 22 to 23, 2026")
- **new** `commit`: Commit, file, files (a commit seal's slip: "4 files · +21 −15"; "Commit" is read out)
- **new** `series.name`: Notes (on the first LinkedIn slide: "No. 2 · Notes"; the number is on LinkedIn and the link
  preview only)
- **new** `linkedin.unroll`: Unroll (on the first slide, with an arrow), `linkedin.sealed`: sealed with {commits}
  (on the last: "sealed with ca6fcf5 and 8aff6b6")
- **gone** "Earlier notes" (every note is in the list now), the 4:5 LinkedIn card and its words, the topic tabs and
  "Choose the notes", the "No." column, the record's "From", "Discussed on LinkedIn" under a note (now a line of its
  facts).

No. 2 (briefbench) carries words of mine for its tally and its LinkedIn cut (its front matter), from its own
paragraphs and the earlier figure: "Posted prompting tips", "0 adopted, of the 59 queued so far", and three middle
slides that quote the note (the second shortens "48 are blocked: they need something a bench cannot fake, like a
real reviewer or real project history."; the third sets "87%" large and goes on "of the worker tokens were Claude
Code re-reading its own 22.5K-token starting context on every call.", dropping "In the first pass,"). The notes'
topics and types are mine too: "What is an AI agent?" Agents, Explainer; "I tried to test the prompting tips people
post" Evaluation, Experiment; "One painting, one cut" This site, Fix.

## 17. Work becomes Projects: your open projects first, each told by its own repository (2026-12-01)

The page is named **Projects** now (its address is still `/work/`, until you say the name is settled). It opens with
"In the open": the projects pinned on your GitHub profile, in your order, in a short list, and one of them open
beside the list with its own picture; under them one link to your GitHub, for the tour (your word, 2026-12-02: "not
every repo, and let them take a tour instead"; "Early work" and its list are gone). Then "At scale", which was "For
clients" ("for client feels low"): the six professional projects as one ruled list, each row its page's link. You
said these six are made up and you will redo them: they are left exactly as they were. The page ends there: "How I
build" is removed, as you asked. Projects shows the things and the Résumé keeps the record (your ask to the Résumé
chat), so the list has no years, roles or figures: a row is the project's title, what it is (the summary already
on its page) and what runs live on its page. The page's own words (`content/pages/work.ts`), all waiting for
your yes:

- **changed** `title`: Projects (was: Work). It is also the name in the header and under the footer's scroll.
- **changed** `intro` (under the title, and on the link preview): Some of what I build is in the open, and this page
  reads it from GitHub. Most of it runs in production at major banks and insurers, so that code is private. (was:
  "Most of what I build runs inside client systems, so the code is private. Each project has its own page: what it
  was, what I did, and what changed. Where a public page exists, it’s linked."; its second and third sentences now
  open "At scale". "In production ... major banks and insurers" is your résumé's own summary; no "client" in it)
- **changed** `meta.description` (search): Projects by Qijin (Jack) Xu: his open projects, read from GitHub, and six
  projects built at scale: LLM agents, a RAG assistant, a fraud model, data platforms. (was: "Six projects by Qijin
  (Jack) Xu: a RAG assistant serving 50,000+ users, …": the figures are the Résumé's now)
- **new** `open.read` (beside "In the open"): Read from GitHub, {date}
- **new** `open.heads` (over the list): Project, Last commit
- **new** `open.states` (where a project stands): An idea, Prototype, Building, In use, Resting, Finished
- **new** `open.since`: Since {year}; `open.touched`: Last commit {date}; `open.repo`: The repository; `open.try`:
  Try it; `open.about`: Read about it
- **new** `open.control` (read out for the one button on a picture): Play, Pause, Draw it again
- `open.all` (the way to the rest, unchanged): All repositories on GitHub. If you would rather it said the tour:
  "Take a tour on GitHub"; say so.
- **new** `index.section` (the second section's name): At scale. My pick for "impressive and more entrepeneur";
  the two I weighed against it: "In production" (your résumé's own phrase, and it pairs with "In the open", but one
  of today's six is still in progress and one was research) and "Enterprise AI" (says what it is, but reads like a
  brochure). Say the word and it changes: it is one line.
- **gone** "How I build", with everything on it: "A model is only as good as the system around it.", "I build those
  systems: …", the drawing and its eight steps, "The generic shape, simplified. No client detail." With them the Ask
  lost the seven groups of questions it answered from those lines (your view of AI, the layers, lineage, the vector
  database, the agent workflow, serving models, guardrails): such a question is now searched, not answered at once.
- **gone** "These are the public pieces.", "Live demo", "The case", "Client work, no public page" (the large cards
  they stood on are gone; each case's own page still has its evidence and the NDA line). Off this page: the six
  figures (50%, 90%, 80%, 321%, 99.9%, 70%), the years, the roles and the one-line outcomes. Each case's own page
  still has its figure, years, role and its Outcome part; the Résumé has the figures in its roles; the one-line
  outcomes now stand only in `llms.txt`.

Each open project's own words are not in this site's files. They are in the project's `.showcase/project.json`
(`docs/SHOWCASE.md`); none of the folders is in its repository yet, so for now they stand in the site's copy,
`content/projects/snapshot.json`. The lines are yours (each repository's description or its README's first sentence);
the captions and the picture descriptions are mine, from your READMEs' own numbers:

- **ink-arcade** (In use). Line: Small games played inside a Chinese ink handscroll painting. Canvas 2D, no
  dependencies, nothing runs when nothing moves. **new** caption: The sword flight, filmed from the game itself.
- **briefbench** (Building). Line: A prompt improver you use every day, and a small bench that checks on your own
  tasks whether it helps. **new** caption: One mark for each of 59 posted tips: 3 showed a gain, 5 were mixed, 4
  showed none, 47 are not measured yet.
- **Northstar** (Building). Line: A personal memory and focus layer for the AI you already use. **new** caption:
  Eight stars for eight build steps: 3 done, the fourth next.
- **Stock Insight** (Building). Line: A ticker-driven “watch everything important” news agent for stocks. **new**
  caption: Its supplier watch checks USGS every five minutes and TWSE hourly, and a case keeps its sources.
- **Logic Foundry** (Prototype). Line: the one you approved before. **new** caption: On a synthetic fixture, 50
  records become eight rules; of 18 cases, 10 agree, 8 abstain, none disagree.
- The four early repositories are off the page (they are pinned on your GitHub profile today, so a visitor on the
  tour meets them there).
- **new** each picture's description for someone who cannot see it (`figure.alt`), five short sentences: in
  `content/projects/snapshot.json`.
- The states are my reading of each README ("early build", "prototype", a release tag). Stock Insight's is a guess.

The rule this bends, and it is yours to decide: these words would be approved where they are written, in each
project's own repository, and checked by the site when it reads them, not listed here each time.

## 18. Notes becomes the Journal: no filter, and a post's page after Anthropic's and OpenAI's (2026-12-02)

You said "Notes sounds weird": you post articles, thoughts, short posts like you'd put on X or LinkedIn, personal
blog posts, anything. So the page is named **Journal**. Its address stays /writing/, and each thing on it is a
**post**. The filter is gone. A post's page now has a ruled bar over its words: your name, the date, the reading
time, and "Copy link". These words in `content/pages/writing.ts` are new or changed (each replaces §16's word where
there was one), all waiting for your yes:

- **changed** the page's name: Journal (was Notes, before that Writing). It appears in the header, the footer's
  scroll, the page's title ("Qijin (Jack) Xu · Journal"), the feed's title ("Qijin Xu · Journal"), llms.txt and
  LinkedIn's first slide ("No. 2 · Journal").
- **changed** `intro` (under "Journal", in your voice): Articles, thoughts and short posts, on the work and on life
  away from it. (was "Written after the work, the way scholars once wrote colophons after a painting…")
- **changed** the page's search description: The journal of Qijin (Jack) Xu: articles, thoughts and short posts, on
  building AI systems and on life away from the work.
- **changed** the feed's description: Articles, thoughts and short posts by Qijin Xu.
- **changed** "note" becomes "post": Read the post, All posts, {total} posts / 1 post (read out, not shown), Finding
  the posts…, More posts, Newer posts, Older posts, About this post.
- **new** `kinds`: Article, Thought, Story (beside Explainer, Experiment, Fix), so a post that isn't from the work has
  a type that fits.
- **new** `share` (in the bar over a post's words): Copy link, Link copied (for a moment, after a press), Discuss on
  LinkedIn (only once a post has been posted there).
- **gone**, with the filter: Filter, Filters, Clear all, Search the notes, All, Find…, Done, No note matches., "{n} of
  {total} notes", the properties Includes, Reading time and Year with their choices (A chart, A picture, A table, A
  quotation, Code, Commits; 1 min, 2–3 min, 4–7 min, 8 min or more), and the list's Project column. A post's project
  is still in its facts.

## 19. The final redesign, first part: the tall painting, the sword formation, Games on ink (2026-12-10)

Your brief, and your correction of its first build: the painting is tall again at a page's top and draws away as
the page is read, a block that is a thing in itself lies on a sheet, Home is personal, and Projects shows the live
pieces. Built so far: the design system, the header and footer, Home and Projects. No sentence of yours was
rewritten. What changed in words, all waiting for your yes:

**Home** shows the sword formation in the painting's own sky, your name with the opening beside it, then Games. The
Ask is not on Home: it is the header's door, the same on every page (section 1 stands as written).

- **new** `swords.hint` (`content/pages/home.ts`, under the opening, where there is a pointer): The swordsman up in
  the sky is out of one. Move through the sky and his swords follow you; press, and they strike. ("One" is the long
  xianxia novel your opening ends on.)
- **new** `swords.hintTouch` (the same line on a phone): The swordsman up in the sky is out of one. Touch the sky and
  his swords come.
- **gone** the Ask's words on Home (`ask.tries`, `ask.placeholder`, `ask.hint`), with the Ask itself.
- **new** the place's name in the Ask's trace ("The painting travels to {place}"), for About: his house. The list
  in `src/features/craft/corpus.ts` had no name for About's place, so every place after it was named one too early.
- **changed** `games.go`, "Play together", is the head over the three games you play with others, not words on each
  link: a game's name is its link to Contact. "Lately on console" heads the other list, as before.
- **off Home:** the sword flight, the game, with its caption, hint, buttons, realms and label (section 14). The
  words are still in `content/pages/home.ts` (`flight`) and the component in `src/features/home/flight/`; no page
  shows them. The swordsman in the sky is the game's own figure, drawn again for the formation. Say whether the game
  should stand somewhere else on the site or live only in `ink-arcade`, and they go or stay.

**Projects** (`content/pages/work.ts`): the list at scale lies on a sheet under the names of its columns, and "Under
the hood" is a part of the page: the three live pieces together, one open at a time.

- **new** `index.heads` (over the list at scale): Project · What it is · Live on this page
- **new** `hood.intro` (beside "Under the hood"): Three working pieces of those projects, running in your browser:
  a grammar that holds a model's output, this site's search grading itself, and the record of where its words came
  from.
- **new** `hood.note` (at the end of that row): Runs in your browser
- **new** `hood.index` (over the pieces' names): Three live pieces
- **new** `hood.from` (before the project a piece comes from): From
- Each piece's sentence is the one it already has on its project's page (`content/craft/hood.ts`, DRAFT there).
- `intro` stands beside the title, and "Read from GitHub, {date}" beside "In the open". The coloured dots are gone:
  a project's state is its word (In use, Building, Prototype).

**Every page:** no new words. The header's door is "Ask the painting" with its key on a laptop and a lens on a
phone, and it opens the sheet on every page.
