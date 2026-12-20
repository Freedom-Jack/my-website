# Qijin Xu / Design language for the personal site

Keep the ink landscape in the current website header. The painting is the visual reference Qijin chose. Everything
around and below it is open for a fresh look, including the navigation and typography.

The header follows the handscroll from Home through About, Work, Journal and Résumé to Contact.
Use the same order for keyboard focus and for the six entries in `SCROLL_MAP`. Only the header changes pages.
On a short move, the landscape travels to its neighbour. A longer jump dissolves between its endpoints.
The mist at each edge changes with its painting in the same gesture.
Each page’s text appears at its reading position at once. Work and Résumé hold the professional material.

## A person over time

Let visitors get to know Qijin through the things he enjoys, writes about and makes. Basketball, games and xianxia
novels are familiar parts of his life. Leave room for new interests and long stretches without updates.

The welcome should still feel like Qijin if his job changes tomorrow. Keep professional work easy to find in Work
and Résumé. Elsewhere, keep the tone relaxed and personal. Let visitors discover his abilities without a sales pitch.
A small detail about a game or a book can be enough.

## What to carry from the painting

**Room for discovery.** The ridge catches the eye first. Someone who lingers notices a tiny house in the mist. Give
the page a clear first impression and a reason to linger. Keep practical actions easy to find.

**Room to breathe.** The foothills fade into paper. That open space is part of the composition. A passage of writing
can belong beside the landscape through its spacing and rhythm alone.

**Ease.** The painting holds up when still. Reading and moving between pages should feel effortless on an ordinary
laptop or phone, even with motion turned off.

## Opening and reading

On a desktop, let the mountain, the path to the house and the mist occupy the first seven to eight tenths
of the window. Keep the seal on the left and the summit in the light. The first line below the mountain
is Qijin’s signature, set at 36–48 px on a laptop and 28–34 px on a phone. Leave the first-person wording
in the local review build. On a laptop the seal and Home sit on the left, with the other five
links on the right. Leave the sky visible between them until the first line approaches the header.
The row is 50 px high on a laptop and 46 px on a phone, with a touch area of at least 44 px per link.

A small turn of the wheel should leave the summit and the path easy to find. The inscription fades in
place before the name reaches its seal. As the view draws closer, mist reaches the path first. Leave the
summit clear of the name. The top centre of each painting holds still.
Halfway down, the mountain and the page share the view. By about three quarters of a desktop screen the
mountain is a faint background. The gesture is reversible and the whole passage fits with the shelf closed.
Portrait phones get a closer crop, with a hint of the folded covers in the first window.

Let the bridge and the terraces recede further behind project drawings, dates and small text.
Keep the quieter lake and ferry recognisable on the short pages. Reduced motion and Pause motion
leave a static picture at the top of the document. The reader can reach every word in either mode.

Check the opening at 1512 × 777 and 1440 × 900, then on a 390 × 844 phone and a narrow screen.
Watch the first wheel, a continuous scroll and the return. Walk the six links in order. Go from Work
to Résumé and back twice, then reverse during a fade. Journal should appear only when selected.

## Six places

- Home pairs the inscription and seal with a signature, a few interests and a choice of cover. The games open in place.
- About introduces Jack through the books he reads and the games he plays. The person comes first, for the eye,
  a keyboard and a screen reader. Then readers can locate the marks in the poem.
- Work opens with projects from a dated selection. Questions and essays open in place.
- Journal groups short entries by month. A drawing or photo can accompany a line. The page can be quiet for a year.
- Résumé puts the latest role within reach. The illustrated timeline can disappear on paper without losing a date.
- Contact makes the address easy to read, select or copy. The other two rows lead to the public profiles.

## What a reader can do

- Slide a finger across the folded covers to read their titles before choosing one.
  Opening a cover keeps the other seven within reach. Use the strips, arrow keys or a touch swipe. A swipe
  reveals the neighbouring title before release. The large image loads only on selection. Closing without
  scrolling returns the reader to the opening composition. A deliberate scroll takes precedence.
- The cover viewer pairs a movable frame with a larger detail. Either picture can be dragged. Full view
  shows the original composition with its credit. In About, choosing a mark locates it in the inscription.
- Dates stay beside individual entries, even when two fall on the same day. The drawing of a shot holds
  the moment the sentence describes. Start it deliberately, scrub it or keep it still.
- Contact confirms a single copy at a time. When clipboard access fails, keep the address selected for a
  manual copy. No action on a different address should inherit the confirmation.
- Diagram labels reveal the evidence behind the ink. On the counting board, separate the measured tips
  from the unmeasured ones. Never infer names or results missing from the edition.
- When an answer quotes a project caption, show the same drawing beside or below it. The reader can
  check a mark without losing the question or changing the original drawing higher on the page.
- An essay can open at the passage a question matched. The reader can return to the question without
  leaving Work. The résumé’s terraces similarly lead to the corresponding dated record and back.

## One component at a time

Judge each proposal in the actual page, alongside the landscape. What does it help someone understand, enjoy or do?
Does it feel at home here? What would the page lose without it?

Decide the form, colour, type and interaction when that component has a purpose.

## The kit

Written on 19 December 2026 from the two objects Qijin kept: the navigation (the painting pulled between the six
places, one stroke under the current name) and the opening every page shares. Every value lives in
`src/styles/tokens.css`, or in the pull's law (`src/features/navigation/scroll-law.ts`). No stylesheet writes a
colour, a type size, an easing or a duration of its own: `npm run ci` fails on one (`src/lib/kit.ts`, run by
`tests/unit/kit.test.ts`; `npm run check:kit` prints them). The few values that stay outside are named there, each
with its reason: the painting's own, a drawing's own units, a size fitted to its box, and print.

**Colour.** Only the painting's. Paper (`--paper`) is the page and the lighter `--sheet` is what a ledger, a leaf or
a slip lies on. Mist white (`--mist`) and the far air (`--air`) are for washes. The inks are `--ink` for text,
`--ink-2` for running text beside a lead and `--ink-3` for labels; `--ink-4` is for marks only. `--indigo`, the deep
wash, colours words that are taken. Azurite (`--azure`) is for marks only: the stroke, a dot, a circle, a slider's
thumb. `--azure-mist` is azurite in the mist, a wash under a picture, and `--shade` is for shadows and scrims.
Cinnabar (`--cinnabar`) belongs to the seal alone; the check knows the three places it stands. A page may use these
tints: `--wash` (azurite at 7 % under what the pointer rests on), `--breath` (the fading azurite under a taken
handle or row), `--scrim` (the dark behind a picture opened over the page), `--shadow-leaf` and `--shadow-lift`. Any
other strength is a kit colour with an alpha, such as `rgb(var(--azure-rgb) / 0.2)`.

**Faces.** Two voices. The ink (`--font-ink`, Shippori Mincho B1) sets names, titles, handles and anything said
large. The text (`--font-text`, Hanken Grotesk) sets running text, labels and the record. The brush exists only as
drawings: the seal and Home's inscription.

**Type.** One scale. Each step is about a fifth larger than the one below it. Sizes are in pixels, on a laptop
1512 wide and on a phone 390 wide.

| Step            | Laptop / phone | For                                                                       |
| --------------- | -------------- | ------------------------------------------------------------------------- |
| `--t-label`     | 11 / 11        | the record's labels, in capitals                                          |
| `--t-note`      | 13 / 13        | small print: a date, a credit, a count                                    |
| `--t-small`     | 15 / 14        | a caption, a gloss, a button                                              |
| `--t-nav`       | 15 / 13.6      | the header's six names                                                    |
| `--t-base`      | 17 / 17        | the page's own size, which anything not set takes                         |
| `--t-body`      | 18 / 17        | running text, at line height 1.62                                         |
| `--t-handle`    | 21 / 18        | a handle, a name in a list, a line said a little larger                   |
| `--t-lead`      | 25 / 20        | a lead, at line height 1.36                                               |
| `--t-sub`       | 30 / 24        | the head of a page's first thing (Home's shelf, the Journal's month)      |
| `--t-heading`   | 36 / 28        | a section's head                                                          |
| `--t-signature` | 45 / 28        | the first thing's own head where it is a line (the Résumé's current role) |
| `--t-display`   | 56 / 34        | the one large line that is not a place's name (the address, a title)      |
| `--t-title`     | 69.6 / 41.3    | a place's name: the opening's title                                       |
| `--t-figure`    | 184 / 88       | a figure set as a picture (a case's number)                               |

Names and titles stand at line height 1, heads at 1.12 to 1.2, leads at 1.36 and running text at 1.62.

**Motion.** What the hand moves follows the pull's spring. A place pulls the scroll to itself with a notch of
140/s² (`NOTCH`), softer for a place further off. The notch is damped critically, so it seats without ringing.
Friction is 1/s plus 0.25 places/s² (`DRAG`, `RUB`), a throw runs at most 4 places a second (`FASTEST`), and past
either end the paper gives at most 0.12 of a place. The spring's time constant, 1/√140, is 85 ms.

What the hand does not move eases on `--ease`, cubic-bezier(0.2, 0.7, 0.1, 1), the curve the pull lets go with. It
takes one of three times measured on the spring:

- `--dur-blink` (140 ms) when a thing goes out of sight or comes back. The spring is half-way.
- `--dur-take` (200 ms) when a thing is taken. The spring is two thirds of the way.
- `--dur-settle` (460 ms) when a thing moves to its place. The spring has seated it to within 3 %.

Anything longer is a whole number of settles: a drawing inks itself in over two. `linear` is used only where the
scroll or the clock is the progress. With motion off (reduced motion, or Pause motion), no transition runs. Every
state stands at once, the stroke is there without drawing in, and the painting stands at the page's top.

**States.** Every handled thing has the same set:

- **At rest.** Its words are in ink (a label in `--ink-3`), with the site's underline in `--line-2` and nothing
  under them.
- **Taken** (under the pointer, focused, or the open one). Its words turn `--indigo`; a header name turns azurite,
  the colour of the stroke it would bring. The underline takes the words' colour, `--breath` lies under a handle or
  a ledger's row, and its chevron moves on, over `--dur-take`.
- **Pressed.** Azurite, at once.
- **Current** (the page you are on, a handle in force, the chosen mark, the open project). Full ink, heavier where it
  is a name, with one stroke of the brush in azurite under it.
- **Busy** (a page on its way). The name in azurite, with a dot of it under the name.
- **Disabled.** It stays at rest: its chevron does not move and the pointer does not take it.
- **Motion off.** The same states, at once.

**Shapes.** Only these:

- **The brush stroke** (`--stroke-cut`: 3 px, turned a degree). It goes under the current place, a handle in force,
  About's chosen mark and Work's open project.
- **The hairline rule** (`--line`, 1 px). It is drawn in from a sheet's edges, and runs from a section's head out to
  the margin.
- **The sheet of lighter paper** (`--sheet`, corners of 14 px, `--shadow-leaf`). Ledgers, leaves and slips lie on it.
- **The chevron cut by the brush** (`components/ui/Arrow`). It is the one mark after a way on.
- **The seal** (`components/layout/InkDefs`). Cinnabar, and the only red.

**Space.** Steps of 4 px: `--s-1` to `--s-10` are 4, 8, 12, 16, 24, 32, 48, 64, 96 and 128. The page lies between
two gutters (`--gutter`) on a folio 86 % of the window wide, up to 1240 px (`--folio`). The header is 50 px tall, 46
on a phone. The opening is part of the kit. On all six places the painting has one height
(`--band-target-place`: min(53vw, 78svh), and min(128vw, 59svh) on a portrait phone). The place's name stands in
its foot at one spot: at 1512 × 777, left 133.6, top 545.5, 69.552 px, with the band's box 642.4 tall. The page's
first thing begins on the name's line in the wide column, and the first window ends on something whole.
