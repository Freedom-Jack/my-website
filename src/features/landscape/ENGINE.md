# The painting

One WebGL2 handscroll, shown in a band across the top of every page, which sinks into the paper and lies behind the
page as it is read (styles/band.css). Windows 1200 px and wider with a hardware
GPU run it live; everywhere else the band shows stills cut from it. The code is the documentation. This file lists
the map and the traps.

## Map

- `places.ts`: where each page stands on the scroll (stretch 0 Home, 1 About, 2 Work, 3 Writing, 4 Résumé, 5 Contact, 6
  the 404), the place downstream of each (`NEXT_PLACE`: how far a page's painting unrolls) and the six places in
  order (`SCROLL_MAP`: the flight's strip). `PageMain` and the navigation both read it.
- `band.ts`: the band's numbers (`BAND`). `band-geometry.ts`: each page's seat and travel on the scroll, from the
  engine's own framing; the server and the tools run it, never the browser.
- `elements.ts`: one on/off flag per painted element. Off skips its code and its `el-<name>` class.
- `engine/index.ts`: the loop, the camera, the views. `engine/renderer.ts`: the contract with the two painters
  (`gl.ts`, `canvas2d.ts`). `engine/shaders.ts`, `compose.ts` (each scene's framing), `palette.ts`, `lights.ts`.
- `engine/figures.ts` + `engine/sets/*.ts`: everything that isn't a mountain (town, boats, pavilion…), drawn in a
  worker (`figures.worker.ts`). `engine/sets/reach.ts`: what lies between two places (boats, a far sail, hamlets,
  sandbars, a rest pavilion, walkers, the far landing), drawn with the town's kit; it is no set of its own: the set
  whose layer covers a reach calls it (`retreat.ts`, `pavilion.ts`, `ferry.ts`; the farmers are in `terraces.ts`).
  The `reaches` flag (`elements.ts`) switches them all off.
- `plates/sink.ts`: the page's side of the live stage. The engine develops each depth layer once into a canvas (a
  plate); the sink lays the plates out and moves them on a scroll timeline.
- `Landscape.tsx`: the plates and the engine's canvas, inside the band. It asks for the engine only at 1200 px and up
  and only after the live probe (`probe.ts`). `targets.ts` reads what a page's `<main>` tells the painting,
  `types.ts` is the engine's contract, `store.ts` holds the live handle.
- Outside this folder: `src/components/layout/Band.tsx` and `BandStill.tsx`, `src/styles/band.css`, the `--band-*`
  tokens in `src/styles/tokens.css`, `src/components/page/PageMain.tsx` (the engine's anchor, `--band-inside`,
  `--travel`), `Inscription.tsx` and `NextPlace.tsx` (what is inscribed in the band), `src/features/navigation/`
  (a page change: `band.ts` lifts the band, `flight.ts` flies the strip where the engine does not run),
  `tools/build-band.ts` and `public/scenes/band/` (the stills).

## Traps

- **SCENE vs PRESENT.** A scene paints a view into its own buffer only when its framing changes. PRESENT composites
  every frame and adds what moves. Never put time into SCENE, or every frame repaints.
- PRESENT has exactly two window slots (`uWin0`, `uWin1`, each with its front layer `uWinN0`, `uWinN1`). Adding a
  third touches `shaders.ts`, `gl.ts` and the `wins` packing together.
- Scene alpha is mist admittance, not opacity.
- Every new texture must be re-made in `hooks.restored` (context loss).
- Figure sets never call `Math.random`: use `own(...)` from `streams(SEED)` so a set draws the same every time. A
  syntax error in one set breaks every page's painting.
- **The canvas is the band's own box**, not the window: `.landscape` fills `.band__clip`, which is
  `100vw / --band-zoom` wide, and the scroll scales the band. So the engine sizes itself from the canvas's layout
  size (`clientWidth`, never its rect) and frames from the window's width (`innerWidth`). What it frames the stage
  from is the anchor, `.band-anchor` (`[data-landscape="strip"]` in `PageMain`): the strip's box at the page's top,
  out of the flow and never seen.
- **The plates' rules** (measured, `plates/sink.ts`): plain layers moved by a transform, and plain rectangular clips.
  No mask, filter or blend mode on the band or anything in it, and no opacity on a box that holds plates: one of
  them costs 15 to 25 % GPU on every scroll frame. The mist at the band's foot is a gradient over the clip's edge.
- Nothing runs when nothing moves. While a page is read, the plates and the still move on the page's scroll timeline
  and the engine draws nothing; the plates' small life is at most 30 fps and sleeps after a minute without input
  (`PLATE_MS`, `PLATE_IDLE`). Below 1200 px no engine byte is fetched. Keep it that way.
- **The stills** (`public/scenes/band/`: each page kind in two parts for wide screens and two for phones, plus
  `transit.webp`, the whole scroll as one strip). They are the painting from the first paint on every device, and
  the live stage lands over them, so the two must stand in the same place: `BandStill` places the parts by the
  manifest's numbers, in window widths of the cut. Cut them with `npm run build:band` from a QA build on port 3100
  (Google Chrome, this machine's GPU).
- **What hashes the stills:** every `.ts` file under `engine/` (comments too), `elements.ts`, `places.ts`, `band.ts`,
  `band-geometry.ts` and `tools/build-band.ts` itself. `npm run build:band -- --check` (in `npm run ci`) fails
  until they are cut again. Only a run that cuts every page writes the hash, and only a run that cuts all six
  places cuts `transit.webp`: `--pages` leaves the check failing.
- The band's numbers stand in three places: `band.ts`, the `--band-*` tokens (three width classes: 1200 px and up,
  640 to 1199, under 640) and the phone's and tablet's numbers in `tools/build-band.ts` (`PHONE`, `PHONE_AT`,
  `TABLET_X`, `TALL`; `LONG` makes the page long for the cut, so a still is never cut short of the page's travel). The page begins inside the band's box (`--band-flow`), in the mist at the painting's foot
  (`--band-mist`): a place's figures must stand above that mist (the phone's begins later: its place stands low).
  From 992 px up (62rem, in a window 34rem tall or more) the page's opening is lifted further into the box
  (`--band-flow`: 0.84 of its height), and a bank of the mist is gathered under it at the painting's lower left
  (`.band__mist::before` in `band.css`: the top of a wide, low ellipse centred on the page's left edge; it begins
  at about 0.72 of the box's height there and thins away towards the right; on a post's page it stands in the
  middle): a place's subject must stand clear of the lower left of its first window, as every place's does today.
  `tests/unit/band.test.ts` holds the wide tokens, the geometry and the stills to the engine;
  the phone's and tablet's numbers agree by hand. The tokens and `band.css` are not hashed: after changing them,
  look at a phone and a tablet yourself.
- A new page kind needs a `PageId` and a place in `places.ts`, its scene and figure set (`engine/compose.ts`,
  `engine/sets/`), its route and phone seat in `tools/build-band.ts` (`ROUTES`, `PHONE_AT`), then a full cut.
- States on `<html>`: `data-live` = `probing` | `on` | `still`; `data-plates="on"` (the plates show and the engine's
  canvas is hidden); `no-landscape` (the still is the painting); `is-still` ("Still the landscape").
- QA builds (`NEXT_PUBLIC_INK_QA=1`): an init script `window.__inkLive = true` skips the probe; `window.__ink` is
  the handle (`stats()`). A flag is switched off in one browser by the preview's panel
  (`src/features/qa/Switches.tsx`), localStorage `ink-elements` = `{"name":false}`, or `window.__elOff`.

- **Which figure layers a page shows:** its own place's, then the next place's (the reach), then the previous
  one's, two at most on one plane (`index.ts` `figSlots`; the shader has two slots). So a reach east of a place is
  drawn by that place's set or the next one's, and a layer melts over 13 % of its width at each end (`shaders.ts`
  `figAt`): what matters stays inside. A set's rect is in three places: its `meta`, `figure-meta.ts` and a unit test.
- **A massif's skew is drawn from its row's number** (`compose.ts` `massifs`: `seat(k) * 31 + j`). A row added or
  removed above others in a stretch's table re-cuts every mountain after it (the lake's peak changed shape that way
  once). Add rows at a table's end, or reuse a row.
- **Rounding is a width in the world** (`ridges.ts` `ROUND`, `ROUND_TERR`), never a share of the view: the stage is
  wider than a window, and `sets/terraces.ts` rounds its own ground by the same radius, so its terraces sit on the
  shader's hills.
- **Open water goes back into the paper toward the viewer** (`shaders.ts`, the water's `cover`; a still mirror holds
  further out), so the lake and the crossing never end on an edge of their own, and a water's window may run past
  its own stretch (the crossing's runs a third of the way into the next: `compose.ts` SCENES).
- **The near layer's crop holds its cloud belt** (`index.ts` `NEAR_BELT`): where the near crests are low, a crop at
  the crests would cut the belt in a ruled line.
- A set that asks for the waterline where there is no water gets -1 (`sceneField` f[1]): fall back to the river's
  level (`retreat.ts` `LEVEL`), or a bank's line drops off the layer in one stroke.

- **The band's files are addressed by `band-files.ts` `bandFile()`**, never by a bare `/scenes/band/...` path: it adds
  the cut's tag, so the top's stills and the tail's strip are always the same cut in a browser's cache.
- **A stretch let in after the others** (About's, stretch 1: `compose.ts` `LET_IN`). The places east of it keep what
  they were composed on: the ridges read their noise one stretch west (`ridges.ts` `planeHeight`), a massif's skew
  is drawn from its old number (`compose.ts` `seat`), and their figure sets are untouched, written at their old
  coordinates and placed east by `shift` (`sets/index.ts`, `figures.ts` `SHIFTS`: the kit answers a set's questions
  about the ground `shift` east and hands its anchors on `shift` east). `figure-meta.ts` holds the rectangles where
  the places stand now. Letting in another stretch means the same three things again.

## No longer here

The closing scene, the glimpse windows, the text keep-outs, the plates' paper veils and edges, the paper band under
the header, and the hero, glimpse and scroll stills with their tools. The engine still holds the code for a closing
window, keep-outs, veils, wake regions, glimpses and its below-1200 px windows, and `targets.ts` still looks for
them, but no page gives it any and the `glimpses` and `boughs` flags are off. The long comments at the top of
`engine/index.ts`, in `types.ts` and in `probe.ts` still describe that layout.
