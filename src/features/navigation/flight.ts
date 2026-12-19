import manifest from '../../../public/scenes/band/manifest.json';
import { bandFile, phoneFrame } from '@/features/landscape/band-files';
import { spareTransfers } from '@/features/landscape/probe';
import { quiet } from '@/features/chrome/still';
import { PLACES, SCROLL_MAP, type PageId } from '@/features/landscape/places';

/**
 * The travel between two pages where the engine does not run (phones, tablets, a laptop without a GPU): the whole
 * scroll, as one strip (public/scenes/band/transit.webp, cut by tools/build-band.ts), flies past in the band from
 * the place being left to the place arrived at, and gives way to the new page's own still once it is there. One
 * image and two transforms, both the compositor's: no frame is drawn by script. The strip is fetched when a visitor
 * first shows where they mean to go (warmFlight, on the first hover or focus of an in-site link) or, since a touch
 * gives no such warning, once the page's first screen is done and the browser is idle (features/navigation/Navigation,
 * features/chrome/first-screen).
 * The strip is laid in the band exactly as a still is (styles/band.css .band__transit: one stretch of the scroll is
 * the band's own scale wide, the waterline on the band's own line), so where it starts is the picture already on
 * screen and where it ends is the picture that takes over.
 */
interface Seat {
  left: number;
  inside: number;
}
interface Transit {
  file: string;
  from: number;
  to: number;
  water: number;
  pages: Partial<Record<PageId, Seat>>;
}
interface Look {
  phone: { a: { x: number } };
  tabletX: number;
}
const M = manifest as unknown as { transit?: Transit; stills: Partial<Record<PageId, Look>> };
const T = M.transit;
const TABLET = '(max-width: 74.99rem)';

/** Adjacent places share a reach. Across a longer gap, dissolve directly
 *  between the two views, without visiting any intervening place. */
export const skipsPlace = (from: number, to: number) => Math.abs(to - from) > 1;

let box: HTMLDivElement | null = null;
let ready = false;
let flying: { cover(): boolean; cancel(): void; pending(): boolean } | null = null;

export const inFlight = () => !!flying;
export const cancelFlight = () => flying?.cancel();
// Never let the destination still flash through an unfinished fade-in.
export const coverFlight = () => flying?.cover() ?? false;

/** Fetch the strip (once), so the first flight has it: called when a visitor first reaches for an in-site link. */
export function warmFlight() {
  if (!T || box?.isConnected || typeof document === 'undefined' || quiet() || spareTransfers()) return;
  const clip = document.querySelector('.band__clip');
  if (!clip) return;
  ready = false;
  box = document.createElement('div');
  box.className = 'band__transit';
  box.style.setProperty('--transit-w', String(T.to - T.from));
  box.style.setProperty('--transit-water', String(T.water));
  const img = new Image();
  img.alt = '';
  img.decoding = 'async';
  img.src = bandFile(T.file);
  box.appendChild(img);
  clip.appendChild(box);
  const done = () => {
    if (img.parentElement === box) ready = img.naturalWidth > 0;
  };
  if (typeof img.decode === 'function') img.decode().then(done, done);
  else img.onload = done;
}

/** Reading changes the strength of the ink. Each place keeps its opening frame. */
function view(page: PageId): { u: number; k: number } | null {
  const seat = T?.pages[page];
  const still = M.stills[page];
  if (!seat || !still) return null;
  const look = matchMedia(phoneFrame).matches ? still.phone.a.x : matchMedia(TABLET).matches ? still.tabletX : 0;
  return { u: seat.left + look / seat.inside, k: seat.inside };
}

/** Keep a resolved gradient at its original size. The new route changes
 *  the height of the painting, the title bank and sometimes the side wash. */
function mistLayer(parent: HTMLElement, source: HTMLElement, pseudo?: string) {
  const style = getComputedStyle(source, pseudo);
  if (pseudo && style.content === 'none') return;
  const layer = document.createElement('div');
  layer.className = 'band__fog';
  const { left, top, width, height, translate, backgroundImage } = style;
  Object.assign(layer.style, { position: 'absolute', left, top, width, height, translate, backgroundImage });
  parent.append(layer);
  return layer;
}

/** Hold the previous view, including the mist and the scale at which it
 *  was being read. No canvas or page content is copied. */
function departure(el: HTMLElement, from: PageId, to: PageId, scale: number, start: string) {
  const clip = el.parentElement!;
  const band = clip.parentElement!;
  const host = band.parentElement!;
  const old = host.querySelector<HTMLElement>('.band__departure');
  const frame = document.createElement('div');
  frame.className = 'band__departure';
  frame.dataset.from = from;
  const scene = document.createElement('div');
  scene.className = 'band__snapshot';
  const { left, top, transform, transformOrigin } = getComputedStyle(band);
  const { width, height } = getComputedStyle(clip);
  const veil = document.querySelector('.band-veil');
  const strength = veil ? 1 - Number(getComputedStyle(veil).opacity) : 1;
  Object.assign(scene.style, { left, top, width, height, transform, transformOrigin, opacity: String(strength) });
  const ink = document.createElement('div');
  ink.className = 'band__print';
  const still = clip.querySelector<HTMLElement>(
    `.band__still[data-page="${from}"]:not(.is-waiting, [data-underpaint])`,
  );
  const reverse = old?.dataset.from === to ? old : null;
  const opacity = reverse ? 1 - Number(getComputedStyle(reverse).opacity) : 1;
  if (still && (!flying || old || el.classList.contains('is-direct'))) {
    ink.style.setProperty('--band-scale', `${scale}px`);
    ink.style.translate = getComputedStyle(still).translate;
    for (const part of still.querySelectorAll('picture')) ink.appendChild(part.cloneNode(true));
  } else {
    // Interrupted pan or history without a retained still.
    const style = getComputedStyle(el);
    ink.style.width = style.width;
    ink.style.translate = style.translate;
    ink.style.transformOrigin = style.transformOrigin;
    ink.style.transform = start;
    ink.appendChild(el.firstElementChild!.cloneNode(true));
  }
  scene.append(ink);
  mistLayer(scene, clip, '::after');
  const mist = band.querySelector<HTMLElement>('.band__mist')!;
  const foot = mistLayer(scene, mist)!;
  mistLayer(foot, mist, '::before');
  frame.append(scene);
  return { frame, host, opacity, reverse };
}

/** Adjacent pages pan. A larger jump crossfades at the two endpoints.
 *  In both cases the strip can hold a destination until its tile decodes. */
export function fly(
  from: PageId,
  to: PageId,
  { history = false, duration = 600 }: { history?: boolean; duration?: number } = {},
) {
  if (!T || quiet() || spareTransfers()) return cancelFlight();
  if (!box?.isConnected) warmFlight();
  const el = box;
  const img = el?.firstElementChild as HTMLElement | null;
  // (no strip yet, or a place off the strip: the stills simply change over)
  if (!el || !img || !ready || typeof el.animate !== 'function') return cancelFlight();
  const span = T.to - T.from;
  const stripWidth = img.offsetWidth;
  const frameWidth = innerWidth;
  const s = stripWidth / span; // px per stretch, as laid out (before the band's own scale)
  const a = view(from);
  const b = view(to);
  if (!(s > 0) || !a || !b) return cancelFlight();
  const width = parseFloat(getComputedStyle(el).getPropertyValue('--band-span')) || innerWidth;
  const reach = width / s; // the visible width in stretches, at full size
  if (a.u < T.from || b.u < T.from || a.u + reach / a.k > T.to || b.u + reach / b.k > T.to) return cancelFlight();
  const at = (v: { u: number; k: number }) =>
    `translate3d(${((-(v.u - T.from) * v.k * 100) / span).toFixed(6)}%, 0, 0) scale(${v.k})`;
  // Another press can arrive mid-pan or during the fade. Read both values before cancelling the old
  // animations. The page underneath may already have changed, so its seat is no longer where we are.
  // A requested jump has no visible destination until commit. If the
  // reader changes their mind, resume at the picture still in front of them.
  const pending = flying?.pending();
  if (pending && from === to) return cancelFlight();
  const current = flying && !pending ? getComputedStyle(el) : null;
  const dissolve = skipsPlace(PLACES[from].stretch, PLACES[to].stretch);
  const start = current?.transform ?? at(a);
  const opacity = current ? Number(current.opacity) : 0;
  const leaving = dissolve ? departure(el, from, to, s, start) : null;
  cancelFlight();
  // Reuse the outgoing picture while the reverse request is pending.
  // Removing it a frame early would briefly show the other place at full strength.
  if (leaving?.reverse) {
    leaving.reverse.style.opacity = String(1 - leaving.opacity);
    leaving.host.append(leaving.reverse);
  }
  const target = at(b);
  el.classList.toggle('is-direct', dissolve);
  const move = el.animate([{ transform: dissolve ? target : start }, { transform: target }], {
    duration: dissolve ? 0 : duration,
    easing: 'cubic-bezier(.45, .05, .2, 1)',
    fill: 'forwards',
  });
  const show = el.animate([{ opacity: dissolve ? 0 : opacity }, { opacity: 1 }], {
    duration: history ? 0 : 110,
    easing: 'linear',
    fill: 'forwards',
  });
  let fade: Animation | undefined;
  const cover = () => {
    if (fade) return true;
    show.finish();
    if (!leaving) return false;
    leaving.reverse?.remove();
    leaving.host.append(leaving.frame);
    fade = leaving.frame.animate([{ opacity: leaving.opacity }, { opacity: 0 }], {
      duration: 310,
      easing: 'ease-in-out',
      fill: 'forwards',
    });
    void fade.finished.then(
      () => leaving.frame.remove(),
      () => {},
    );
    return true;
  };
  if (dissolve && !history) {
    // The request can be slow. Do not change the scene until the route commits.
    show.pause();
    show.currentTime = 0;
  }
  el.classList.add('is-flying');
  if (history) cover();
  let hide: Animation | undefined;
  let waiting: MutationObserver | undefined;
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    waiting?.disconnect();
    removeEventListener('resize', resize);
    move.cancel();
    show.cancel();
    hide?.cancel();
    fade?.cancel();
    leaving?.frame.remove();
    leaving?.reverse?.remove();
    el.classList.remove('is-flying', 'is-direct');
    if (flying === me) flying = null;
  };
  // A rotation invalidates both endpoints. Fall back to the responsive
  // still. A mobile address bar moving on its own keeps the same frame.
  const resize = () => {
    if (innerWidth !== frameWidth || img.offsetWidth !== stripWidth) end();
  };
  addEventListener('resize', resize);
  const me = { cover, cancel: end, pending: () => dissolve && !fade };
  flying = me;
  // Keep the arrived view until the right sheet is actually visible. A
  // timer would show the previous page again on a slow connection. While
  // waiting for a response or decode we need no animation frames at all.
  const reveal = async () => {
    if (over || !el.parentElement?.querySelector(`.band__still[data-page="${to}"]:not(.is-waiting)`)) return;
    waiting?.disconnect();
    if (fade) {
      // The strip only fills in for a late tile. Uncover the real picture
      // under the outgoing view, with no second fade at the water's edge.
      show.cancel();
      void fade.finished.then(end, end);
      return;
    }
    // On a slow response, the new waterline may still be settling after
    // the horizontal trip. Let it meet the still before handing over.
    const settling = el
      .getAnimations()
      .filter((a) => 'transitionProperty' in a && a.transitionProperty === 'translate');
    if (settling.length) await Promise.allSettled(settling.map((a) => a.finished));
    if (over) return;
    hide = el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 220,
      easing: 'linear',
      fill: 'forwards',
    });
    void hide.finished.then(end, end);
  };
  void move.finished.then(() => {
    if (over || !el.parentElement) return end();
    waiting = new MutationObserver(() => void reveal());
    waiting.observe(el.parentElement, {
      subtree: true,
      childList: true,
      attributeFilter: ['class', 'data-page'],
    });
    void reveal();
  }, end);
}

/**
 * The strip under the hand (features/navigation/pull.ts), where the engine does not run: the same strip a page
 * change flies past, laid at whatever position the hand gives it. The page's own still rides with it, on top, so
 * the place the hand takes hold of stays as sharp as it was, and the places beside it come in on the strip.
 * Nothing here runs by itself: every picture is one the caller asks for.
 */
export interface StripGrip {
  /** CSS px a place. */
  scale: number;
  /** World x (places) at the still's left edge when the scroll stands at `at`: the hand's mapping. */
  leftAt(at: number): number;
  /** Lay the strip at `at`. Returns what it could not show (places): past the strip's own ends. */
  show(at: number): number;
  /** The scroll has settled on another place: the strip holds until that place's still is on show. */
  land(to: PageId): void;
  /** Back where it began: the still is the painting again. */
  drop(): void;
}

/** Where each of the six places stands on the strip (world x at the still's left edge), or null without a strip. */
export function placeLefts(): number[] | null {
  const lefts = SCROLL_MAP.map((p) => view(p.still)?.u);
  return lefts.every((u) => typeof u === 'number') ? (lefts as number[]) : null;
}

/** How far west the strip goes between two places' views (CSS px), where a flight between them can be flown. */
export function flightSpan(from: PageId, to: PageId): number | null {
  const img = box?.firstElementChild as HTMLElement | null;
  const a = view(from);
  const b = view(to);
  if (!T || !box?.isConnected || !img || !ready || !a || !b || a.k !== 1 || b.k !== 1) return null;
  const s = img.offsetWidth / (T.to - T.from);
  return s > 0 ? (b.u - a.u) * s : null;
}

let held: { drop(): void } | null = null;
export const dropGrip = () => held?.drop();

export function gripStrip(from: PageId): StripGrip | null {
  if (!T || quiet() || spareTransfers()) return null;
  if (!box?.isConnected) warmFlight();
  const el = box;
  const img = el?.firstElementChild as HTMLElement | null;
  if (!el || !img || !ready) return null;
  const span = T.to - T.from;
  const stripWidth = img.offsetWidth;
  const s = stripWidth / span;
  const lefts = SCROLL_MAP.map((p) => view(p.still));
  const here = view(from);
  if (!(s > 0) || !here || lefts.some((v) => !v || v.k !== 1) || here.k !== 1) return null;
  const width = parseFloat(getComputedStyle(el).getPropertyValue('--band-span')) || innerWidth;
  const reach = width / s;
  const offs = lefts.map((v, i) => v!.u - i);
  const last = offs.length - 1;
  const leftAt = (at: number) => {
    const k = Math.min(last - 1, Math.max(0, Math.floor(at)));
    const f = Math.min(1, Math.max(0, at - k));
    return at + offs[k]! + (offs[k + 1]! - offs[k]!) * f * f * (3 - 2 * f);
  };
  cancelFlight();
  held?.drop();
  const clip = el.parentElement;
  const still = clip?.querySelector<HTMLElement>(`.band__still[data-page="${from}"]:not(.is-waiting)`) ?? null;
  let over = false;
  let hide: Animation | undefined;
  let waiting: MutationObserver | undefined;
  const end = () => {
    if (over) return;
    over = true;
    waiting?.disconnect();
    hide?.cancel();
    el.classList.remove('is-held');
    el.style.removeProperty('transform');
    still?.style.removeProperty('transform');
    still?.classList.remove('is-riding');
    if (held === me) held = null;
  };
  const me = { drop: end };
  held = me;
  el.classList.add('is-held');
  still?.classList.add('is-riding');
  return {
    scale: s,
    leftAt,
    show(at) {
      if (over) return 0;
      const want = leftAt(at);
      const u = Math.min(T.to - reach, Math.max(T.from, want));
      el.style.transform = `translate3d(${((-(u - T.from) * 100) / span).toFixed(5)}%, 0, 0)`;
      if (still) still.style.transform = `translate3d(${(-(u - here.u) * s).toFixed(2)}px, 0, 0)`;
      return want - u;
    },
    land(to) {
      if (over) return;
      let revealing = false;
      const reveal = async () => {
        if (over || revealing || !clip?.querySelector(`.band__still[data-page="${to}"]:not(.is-waiting)`)) return;
        revealing = true;
        waiting?.disconnect();
        if (typeof el.animate !== 'function') return end();
        // The new page can have more or less sky over the water: the strip goes to the new waterline first
        // (styles/band.css), and only then gives way to the still that already stands there.
        const settling = el
          .getAnimations()
          .filter((a) => 'transitionProperty' in a && a.transitionProperty === 'translate');
        if (settling.length) await Promise.allSettled(settling.map((a) => a.finished));
        if (over) return;
        hide = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'linear', fill: 'forwards' });
        void hide.finished.then(end, end);
      };
      if (!clip) return end();
      waiting = new MutationObserver(() => void reveal());
      waiting.observe(clip, { subtree: true, childList: true, attributeFilter: ['class', 'data-page'] });
      void reveal();
    },
    drop: end,
  };
}
