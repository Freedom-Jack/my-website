# The path · redesigning everything outside the painting

Qijin asked for this file on 17 December 2026, after seven rounds of redesign proposals and two fresh sessions had
gone in circles. It records how the work goes from now on. Follow it. Only Qijin changes it, through the director
session (see Roles). Where it and [SITE-90.md](SITE-90.md) differ about anything outside the painting, this file wins.
For everything else (the painting, the hard rules, performance, content), [AGENTS.md](../AGENTS.md) and
[DESIGN.md](DESIGN.md) stand.

## Why this path

He wants a site that is cool and refined, with a Chinese ink spirit, with one design language reaching every part.
He points to [YHMX](https://yhmx6.github.io/YHMX/) as the level of finish. Its public repository, read in full on
17 December 2026, shows how that level was reached:

- An AI agent built it. Its owner is not a designer. He judged screenshots at his own window size and said what was
  wrong.
- It took about 447 recorded trials (2,560 screenshots), 146 of them rejected, each with its reason written down.
  The first version, a photographer in the snow beside a fixed sidebar, was ordinary.
- It became itself once it had a world: a railway through three stations. Every page and every interface part then
  became an object of that world, built for real: navigation is a dial with detents, the profile is a badge swinging
  on a lanyard, the journal is a recorder printing paper tape, the projects are machines that come apart.
- Its ornament is not drawn separately. One terrain prints the dial's grip, the badge's back, the page transitions
  and the posters, so everything reads as one hand.
- A small kit (5 colours, 3 fonts, 1 easing, 1 spring law) and one set of states were written down once objects
  existed, not before.
- Every complaint became an automatic check run at 63 window sizes, including the owner's own.

Here the opposite happened. Each round drew a "design language" as boards and static pictures, aimed to finish in one
round, and graded itself. The outcomes were stitched motifs, a game's colours pasted onto the painting, today's site
again, and finally a poster that read as a slide deck.

Our world already exists: one handscroll, one river, six places. What is missing are its objects.

## What stays

- The painting and how it moves: the tall opening, the descent into paper while reading, travel between places, a
  dissolve on a long jump. Never recoloured, nothing lettered on it except Home's inscription.
- The hard rules, the performance bar, the nav order and the six places, as AGENTS.md states them.
- The content work done in Site 90 (About's reading order, ordinary and review builds, the checks). It is the base the
  rounds build on.
- Everything else outside the painting can change: navigation, type, layout, components and motion. Site 90's
  "Preserve these decisions" (the fonts, the folded collection, "no new component") gives way here as each new object
  is accepted.

## The world and its objects

- **One world.** Each page's object belongs to its place on the scroll. Home sits on the mountain with the traveller,
  About in his house in the valley, Work in the river town, Journal in the lake pavilion, Résumé in the terraced
  fields, Contact at the ferry. The current place is one piece of state that every page, dialog and footer reads.
- **Objects hold real content.** Each object is the container for something true about him: the games he played,
  the books he reads, his projects, his record. Decoration with nothing in it is out. Hobbies turned into symbols
  have failed before ("meaningless").
- **Built for real.** An object can be handled. It responds to drag, keys and touch, carries momentum and settles
  into place, and sleeps when still. It works with motion off and on a phone. The way it moves is modelled on the
  real object, and the invariant behind that is tested.
- **Ornament from the painting's own data.** Ridge lines, mist, the river, the seal and the inscription drawing come
  from the engine and the existing drawings. Never draw a new style or scale beside the painting.
- **Colour only from the painting:** ink, azurite, mist white and paper. Cinnabar is for the seal alone. Presence
  comes from craft, composition and motion. It never comes from a new colour, a poster-sized name or heavy black bars.
- **The kit comes second.** After the first two objects are accepted, write the tokens, type roles, one spring law,
  the states and the shape family into DESIGN.md. Every later object uses them.

## Order of work

1. **Navigation**, the one object every page carries. It is the scroll itself, taken in the hand. First hypothesis:
   the painting at a page's top can be gripped and pulled sideways. It moves with the hand, carries momentum and
   settles on a place, and that place's page arrives. The six names in the header stay as the way for a press and
   for keys, and their mark follows the painting.
2. **The opening every page shares** (his word, 19 December 2026). Each page's first component is in one format
   under one height of painting, so nothing shifts when a page arrives. It is the first visible piece of the kit.
   Kept on 19 December 2026, with two words of his: no phrase and no sentence beside a title (what a page is gets
   shown, not told), and less of his name on the site (later, on his word).
   His own idea the same day: on Home the brush writes the title in under the painting as the page arrives. After
   four passes (the poem written; one flowing sweep; two large words on one trail; the same with a thick bristle
   brush) he set it aside the same day and moved on. It is parked, not rejected.
3. **The kit**, written from the accepted objects.
4. **Then one object per page:** Résumé, About, Journal, Contact, and Home's games. Work was tried first (18 and
   19 December: the projects in one column beside one open leaf). He saw no difference and nothing worse, and said
   the components are the weak part on every page. It is the base and waits for the kit.

Tried first and rejected on 18 December 2026: Home's games as a revolving lantern. He asked for the main session's
rounds to go to larger and more important things. Small objects and polish, Home's games among them, wait for
cheaper rounds.

A hypothesis is only a starting point. The order and the objects change only on his word.

## Roles

- **Qijin** judges the live result and gives his verdict in the director session. Only he changes this file.
- **The director** is one main session. It:
  - reads this file and the ledger before anything else;
  - writes each round's brief and starts one round session for it;
  - reviews the real renders itself against the ledger, not the round's own report;
  - shows him the live preview and records his verdict, in his words, in the ledger;
  - keeps this file current.

  It never writes site code. When its conversation grows long, a new director starts from the starter prompt at the
  end of this file: the files are the memory, not the conversation.

- **A round session** builds one object in its own git worktree, on a branch from the base. It stops after the round.
  It never changes this file or records verdicts. It never commits to the base, pushes or deploys.

## One round

1. **Brief**, written by the director. It names:
   - the object and the real content it holds;
   - its place in the world;
   - when it is done;
   - the ledger entries that apply, quoted.
2. **Build.** A first running preview comes within about 30 minutes, and the whole round takes about 60 to 90 minutes.
   The work happens in the real site, on the real page, under the real painting.
3. **Self-check**, all run by the round session:
   - screenshots at 1512 × 777 and 390 × 844, with motion on and off, plus one in-between state of the main
     interaction;
   - `npm run typecheck` and `npm run lint`;
   - the affected end-to-end specs and the layout sweep (below);
   - the hard-rule checks.

   The round ends with a short report: what it made, why, where it is still weaker than YHMX, and what it did not
   check.

4. **Review.** The director opens the preview and looks for itself, then checks the result against the ledger.
   Anything that repeats a rejected entry goes back to the round session before he sees it.
5. **Verdict.** He sees it live. The director records the result in the ledger: his words, the screenshots, and the
   state (kept, rejected, repurposed or continue).
6. **After.**
   - Kept work merges into the local design branch. Nothing is pushed without his word.
   - Rejected work stays on its branch so it can be compared later.

## Rules against the loop

1. No more boards, static comps, reference hunts or design-language documents ahead of objects. Every proposal is a
   running page in the real site.
2. One object per round, one round session at a time on the same files.
3. Check the ledger before every brief and every change. A rejected idea comes back only if he asks for it.
4. If two rounds on the same object fail for the same reason, stop polishing and change the object.
5. The games and sites he names are examples of a method and of a level of finish. Never copy their colours, their UI
   or their look.
6. No poster or title-slide compositions:
   - no huge name;
   - no full-width heavy band;
   - no lettering on the painting.
7. An object must hold real content and must work better than a plain list of the same content.
8. Hard rules and the performance bar are checked every round. Nothing runs when nothing moves.
9. Every fact comes from `content/`. New words go to NEW-WORDS.md for his approval, and objects should need few
   words.
10. Self-grading does not count. Only his verdict on the live page decides, and the director's review comes before it.

## Quality machinery, built along the way

- **A layout sweep at a size matrix.** It covers 1512 × 777, 1440 × 900, 1280 × 720, 390 × 844, 320 × 690 and a
  landscape phone. It checks that the centre of every control is hit-testable, that nothing crosses the window edge,
  and that controls do not overlap.
- **Pixel contrast.** The existing a11y check already measures it; extend it to each new object.
- **Every complaint becomes a check**, with a one-line reason, once it can be measured.
- **Performance** is measured by `npm run check:budgets` on a QA build, as AGENTS.md says, whenever an object lands.

## Cost and pace

- A round costs about what one direction of round 7 cost, roughly 200k to 400k tokens.
- Expect many small rounds. YHMX took weeks and hundreds of sessions.
- The aim is visible progress every round, not one dazzling reveal.
- The main session and its rounds work on the large things: what a visitor meets in the first window or on every
  page. Small objects and polish run later as cheaper rounds.

## The ledger

Every trial and verdict lives in a private ledger outside the repository, because it holds unapproved proposals and
screenshots. Its location is in the owner's local Claude memory (the `development-path` note), and the director
passes it to each round. Each entry has these fields:

- id and date;
- object;
- what was tried;
- his words;
- why it failed or worked;
- pictures;
- the rule it adds.

## Before the first round

- The base: the Site 90 working tree, committed locally on `codex/site-90` once he says yes (not pushed), so that
  each round can branch from it.
- The ledger, seeded with rounds 1–7 and the two fresh sessions.

## Starting the director

Paste this into a new session opened in this repository (he may paste it in Chinese; the meaning is the same):

> You are the director of this site's redesign. First read docs/PATH.md, then the ledger it names, and follow them.
> You do not write site code yourself: start one round session for each round. When it is done, open the real page
> yourself and check it against the ledger before showing me. Record my words in the ledger. Begin with the next
> round PATH.md names.
