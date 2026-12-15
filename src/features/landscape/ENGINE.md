# The painting

The handscroll spans the top of every page. Every device starts with stills cut from the WebGL2 painting.
At 1200 px and above the probe can enable the live wash or the full scene painter, depending on the GPU
and measured frame cadence. The same composition works with motion off.

## Opening and navigation

Reading enlarges each painting linearly to 116% about the top centre of the viewport. On screens wider
than the 1920px cut, the centre of that cut remains fixed. On Home, two banks of mist travel with the
signature and shelf. The paper grain reaches the peak later. On a laptop the signature begins at about 78%
of the window and the paper reaches its reading strength after 76svh. The header takes its own paper just
before the first line reaches it. The inscription fades in its original position. The browser caps the timeline
at the end of a short document. The folded Home has enough room to finish. For a browser without native
scroll timelines, `src/features/navigation/band.ts` drives the same paused keyframes from the scroll
position. With motion reduced or paused the band leaves with the page.

For a header press, read the stretch numbers in `places.ts`. Neighbours can pan along the strip.
A longer jump holds the previous picture until the route commits. Its scale, footing and mist fade together
over the destination in 310ms. The travelling strip stands in only until the destination tile is ready.
On arrival the tile replaces the strip under the same fade. The water can wake with that tile.
The transition must be interruptible, including a return from Résumé to Work
while the first fade is still in progress. The reading surface never joins that animation.
`tests/e2e/band.spec.ts` and `tests/e2e/flight.spec.ts` cover the two gestures separately.

## Map

- `places.ts` assigns a stretch to each place. `SCROLL_MAP` records the order of the six destinations.
  The 404 has its own scene beyond the ferry. `NEXT_PLACE` and the extra travel in the stills describe the
  wider art available to the cutting tools. The older comments about westward travel in the hashed cut
  sources describe the original composition. Reading keeps each view at its own place on the scroll.
- `band.ts` and `band-geometry.ts` hold the composition and the space reserved when cutting stills.
- `elements.ts`: one on/off flag per painted element. Off skips its code and its `el-<name>` class.
- `engine/index.ts`: the loop, the camera, the views. `engine/renderer.ts`: the contract with the two painters
  (`gl.ts`, `canvas2d.ts`). `engine/shaders.ts`, `compose.ts` (each scene's framing), `palette.ts`, `lights.ts`.
- `engine/figures.ts` + `engine/sets/*.ts`: everything that isn't a mountain (town, boats, pavilion…), drawn in a
  worker (`figures.worker.ts`). `engine/sets/reach.ts`: what lies between two places (boats, a far sail, hamlets,
  sandbars, a rest pavilion, walkers, the far landing), drawn with the town's kit; it is no set of its own: the set
  whose layer covers a reach calls it (`retreat.ts`, `pavilion.ts`, `ferry.ts`; the farmers are in `terraces.ts`).
  The `reaches` flag (`elements.ts`) switches them all off.
- `plates/sink.ts` lays out the separate depth layers of the full painter. They keep their initial alignment.
  The whole band shares one scale and one paper veil.
- `Landscape.tsx`: the plates and the engine's canvas, inside the band. It asks for the engine only at 1200 px and up
  and only after the live probe (`probe.ts`). `targets.ts` reads what a page's `<main>` tells the painting,
  `types.ts` is the engine's contract, `store.ts` holds the live handle.
- `src/components/layout/Band.tsx` and `BandStill.tsx` place the initial view. The CSS in
  `src/styles/band.css` and `tokens.css` sets its scale, mist and reading distance. `PageMain.tsx`
  supplies the camera anchor. `Inscription.tsx` holds the verse. The stills are in `public/scenes/band/`.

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
- The reading timeline animates the band and paper. No painting task follows the wheel. Active painters can
  update their mist or figures until idle. Below 1200 px no engine byte is fetched.
- **The stills** (`public/scenes/band/`: each page kind in two parts for wide screens and two for phones, plus
  `transit.webp`, the whole scroll as one strip). They are the painting from the first paint on every device, and
  the live stage lands over them, so the two must stand in the same place: `BandStill` places the parts by the
  manifest's numbers, in window widths of the cut. Cut them with `npm run build:band` from a QA build on port 3100
  (Google Chrome, this machine's GPU).
- **What hashes the stills:** every `.ts` file under `engine/` (comments too), `elements.ts`, `places.ts`, `band.ts`,
  `band-geometry.ts` and `tools/build-band.ts` itself. `npm run build:band -- --check` (in `npm run ci`) fails
  until they are cut again. Only a run that cuts every page writes the hash, and only a run that cuts all six
  places cuts `transit.webp`: `--pages` leaves the check failing.
- The cut, the layout and the camera must agree. Check `band.ts`, the `--band-*` tokens and
  `tools/build-band.ts` together. The wide opening on Home uses an 84svh painting and a signature at
  92.5% of that height. The other five places use different heights and a common baseline in the mist.
  The bridge and terraces use a stronger reading wash. Tablet, portrait phone, short window and direct
  article views have their own crops. Verify them in the browser, including the first partial scroll.
  CSS does not enter the hash of the stills. Keep the subject above the final bank of mist.
- A new page kind needs a `PageId` and a place in `places.ts`, its scene and figure set (`engine/compose.ts`,
  `engine/sets/`), its route and phone seat in `tools/build-band.ts` (`ROUTES`, `PHONE_AT`), then a full cut.
- States on `<html>`: `data-live` = `probing` | `on` | `still`; `data-plates="on"` (the plates show and the engine's
  canvas is hidden); `no-landscape` (the still is the painting); `is-still` ("Pause motion").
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
