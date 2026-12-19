import { SCROLL_MAP } from '@/features/landscape/places';
import { currentMain } from '@/features/landscape/targets';

/**
 * THE NAMES ON THE SCROLL. Each of the six places is named where its painting goes into the paper: the page's
 * title (components/page/Opening). The names belong to the scroll, so while the painting moves they move with it:
 * the title of the place being left goes with its place, and the next place's comes in with the painting, on the
 * same line, so the page that arrives finds its title already standing there.
 *
 * At rest there is nothing here: the page's own <h1> is the title. While the painting moves, one layer over the
 * page (styles/opening.css .open-ride) carries the six names, each a transform on the compositor, and the page's
 * own <h1> is out of sight (still in the document, still focusable). The layer is made by script on the first
 * move, from the header's own words: no second copy of them in the page's HTML.
 *
 *   under the hand     rideTitles(at, ...) every frame the pull paints (./pull.ts)
 *   a pressed name,    travelTitles(...) once: the names go the painting's way in the painting's time
 *   Back, Forward
 *   a far name         fadeTitles(...): the old name goes out where it stands as the new page's comes in
 *
 * Nothing is measured and nothing runs while nothing moves.
 */
let layer: HTMLElement | null = null;
let spans: HTMLElement[] = [];
let widths: number[] = [];
let at: { x: number; y: number } | null = null; // where the page's own title stands in the window (CSS px)
let active = false;
let running: Animation[] = [];
let waiting: { done: boolean; arrived: boolean } | null = null;

const root = () => document.documentElement;
// (Home's place is held by its written piece: .open__at marks where a name stands on the other five)
const own = () => currentMain()?.querySelector<HTMLElement>('.open__at, .open__name') ?? null;

/**
 * Home's place on the scroll carries no name: its piece is written there once the painting rests
 * (features/home/Written). Leaving Home, the finished writing goes with the painting as a name does; toward Home
 * nothing stands at its place until the brush writes.
 *
 * Where the piece stands is kept from Home's own page (keepPiece), since Back, Forward and a far name begin once
 * the next page is in and Home's is gone.
 */
let piece: { src: string; left: number; top: number; width: number; height: number; window: string } | null = null;
const windowNow = () => `${innerWidth}x${innerHeight}`;

/** Home's written piece as it stands in the window: its picture, and its box from the title's place. */
export function keepPiece() {
  const main = currentMain();
  const mark = main?.querySelector<HTMLElement>('.open__at');
  const el = main?.querySelector<HTMLElement>('.written');
  const art = el?.querySelector('img');
  // (its picture is asked for once the page is laid out: until then there is nothing to keep)
  if (!mark || !el || !art?.currentSrc) return;
  const m = mark.getBoundingClientRect();
  // (the picture's own box: the sweep's sheet is larger than the row it lies in)
  const b = art.getBoundingClientRect();
  piece = {
    src: art.currentSrc,
    left: b.left - m.left,
    top: b.top - m.top,
    width: b.width,
    height: b.height,
    window: windowNow(),
  };
}

function dressHome(leaving: boolean) {
  const home = spans[0];
  if (!home) return;
  home.replaceChildren();
  home.style.width = '0px';
  if (!leaving) return;
  keepPiece();
  // (a window that has changed size since Home was on show has no true place for it: nothing travels)
  if (!piece || piece.window !== windowNow()) return;
  const copy = new Image();
  copy.decoding = 'sync';
  copy.alt = '';
  copy.src = piece.src;
  copy.style.cssText =
    `left:${piece.left.toFixed(2)}px;top:${piece.top.toFixed(2)}px;` +
    `width:${piece.width.toFixed(2)}px;height:${piece.height.toFixed(2)}px`;
  home.append(copy);
  home.style.width = `${(piece.left + piece.width).toFixed(2)}px`;
}

function build(): boolean {
  if (layer?.isConnected && spans.length === SCROLL_MAP.length) return true;
  const names = SCROLL_MAP.map(
    (p) => document.querySelector<HTMLElement>(`.site-nav a[href="${p.href}"]`)?.dataset.place,
  );
  if (names.some((n) => !n)) return false;
  layer?.remove();
  layer = document.createElement('div');
  layer.className = 'open-ride';
  layer.setAttribute('aria-hidden', 'true');
  spans = names.map((name, i) => {
    const span = document.createElement('span');
    if (i) span.textContent = name!;
    layer!.append(span);
    return span;
  });
  document.body.append(layer);
  return true;
}

function still() {
  for (const a of running) a.cancel();
  running = [];
  waiting = null;
}

/**
 * The layer comes up over the page's own title, which stands at the page's top. `leaving`: the travel begins at
 * Home, whose writing goes with it.
 */
function begin(mode: 'is-titling' | 'is-title-fade', leaving: boolean): boolean {
  const title = own();
  if (!title || !build()) return false;
  const box = title.getBoundingClientRect();
  if (box.bottom <= 0 || box.top >= innerHeight) return false;
  root().classList.remove('is-titling', 'is-title-fade');
  root().classList.add(mode);
  at = { x: box.left, y: box.top };
  dressHome(leaving);
  widths = spans.map((s) => s.offsetWidth);
  for (const s of spans) {
    s.style.visibility = 'hidden';
    s.style.removeProperty('opacity');
  }
  active = true;
  return true;
}

const spot = (x: number) => `translate3d(${x.toFixed(2)}px, ${at!.y.toFixed(2)}px, 0)`;

/** Under the hand: the scroll stands at `at` (places), `leftAt` is the camera's rule and `scale` its px a place. */
export function rideTitles(position: number, leftAt: (at: number) => number, scale: number) {
  if (running.length) still();
  if (!active && !begin('is-titling', !!currentMain()?.querySelector('.written'))) return;
  const left = leftAt(position);
  for (let i = 0; i < spans.length; i++) {
    const x = at!.x + (leftAt(i) - left) * scale;
    const seen = x + widths[i]! > -4 && x < innerWidth + 4;
    const s = spans[i]!;
    s.style.visibility = seen ? 'visible' : 'hidden';
    if (seen) s.style.transform = spot(x);
  }
}

/** Nothing may move (reduced motion, Still), or the window changed: the page's own title, at once. */
export function cutTitles() {
  still();
  if (!active) return;
  active = false;
  root().classList.remove('is-titling', 'is-title-fade');
}

/**
 * The painting rests and its page is in: the page's own title is the title again. Names still on their way (a
 * pressed name's page can be in long before the painting has got there) finish their way first.
 */
export function restTitles() {
  if (waiting && !waiting.done) waiting.arrived = true;
  else cutTitles();
}

const settle = () => {
  if (waiting?.done && waiting.arrived) cutTitles();
};

/** The page a travel was bound for is in. */
export function arriveTitles() {
  if (waiting) {
    waiting.arrived = true;
    settle();
  }
}

/**
 * A pressed name, Back or Forward between two neighbours: the names go the painting's way in its own time.
 * `shifts` is how far west the painting has gone (CSS px) at even steps of that time, from 0 to the whole way.
 * `arrived`: the page bound for is in already (Back, Forward); otherwise the layer waits for arriveTitles().
 */
export function travelTitles(
  from: number,
  to: number,
  shifts: number[],
  { ms, easing = 'linear', arrived = false }: { ms: number; easing?: string; arrived?: boolean },
) {
  const whole = shifts[shifts.length - 1];
  if (!build() || from === to || !spans[from] || !spans[to] || shifts.length < 2 || !whole) return;
  // (a second name pressed while the names are on their way: they go on from where they are)
  const onWay = at && running.some((a) => (a.effect as KeyframeEffect | null)?.target === spans[from]);
  const lead = onWay ? spans[from].getBoundingClientRect().left - at!.x : 0;
  still();
  if (!begin('is-titling', from === 0)) return;
  if (typeof spans[from].animate !== 'function') return cutTitles();
  const state = { done: false, arrived };
  waiting = state;
  const go = (el: HTMLElement, start: number) => {
    el.style.visibility = 'visible';
    el.style.transform = spot(start - whole);
    return el.animate(
      shifts.map((s) => ({ transform: spot(start + lead - (whole + lead) * (s / whole)) })),
      { duration: Math.max(0, ms), easing, fill: 'forwards' },
    );
  };
  running = [go(spans[from], at!.x), go(spans[to], at!.x + whole)];
  void running[0]!.finished.then(
    () => {
      if (waiting !== state) return;
      state.done = true;
      settle();
    },
    () => {},
  );
}

/** A far name: the painting dissolves between two places, and so do their names, where they stand. */
export function fadeTitles(from: number, ms = 310) {
  still();
  const title = own();
  if (!title || !build() || !spans[from] || typeof title.animate !== 'function') return;
  if (!begin('is-title-fade', from === 0)) return;
  const state = { done: false, arrived: true };
  waiting = state;
  const old = spans[from];
  old.style.visibility = 'visible';
  old.style.transform = spot(at!.x);
  running = [
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }),
    title.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in-out' }),
  ];
  void running[0]!.finished.then(
    () => {
      if (waiting !== state) return;
      state.done = true;
      settle();
    },
    () => {},
  );
}
