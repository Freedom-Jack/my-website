import { SCROLL_MAP, type PageId } from '@/features/landscape/places';
import { keepRide } from '@/features/landscape/ride';
import { canPan, landscape } from '@/features/landscape/store';
import { currentMain } from '@/features/landscape/targets';
import type { LandscapeHandle } from '@/features/landscape/types';
import { quiet } from '@/features/chrome/still';
import { dropGrip, gripStrip, placeLefts, warmFlight } from './flight';
import { cutMark, restMark, showMark } from './mark';
import { cutTitles, restTitles, rideTitles } from './titles';
import {
  MOST_GIVE,
  advance,
  heading,
  hold,
  positionFor,
  pullTo,
  release,
  rest,
  settled,
  type Scroll,
} from './scroll-law';

/**
 * THE PULL: the handscroll taken in the hand. At a page's top the painting can be gripped (a mouse, a finger, a
 * pen) and pulled sideways. It stays under the hand: the painted point under the finger stays under the finger,
 * by the camera's own geometry. Let go, it carries on, settles on one of the six places and stops
 * (./scroll-law.ts), and that place's page arrives.
 *
 * What is pulled is the painting itself: the live stage where the engine runs (its camera held at the hand's
 * position, one scene a frame), and the whole scroll's strip where it does not (./flight.ts). The page's words
 * never move: they go a little into the mist as the painting leaves their place, and the new page's stand at
 * their reading position at once.
 *
 * The hand is never taken from the reader. A grip begins only on the painting itself (the page's grip box: never
 * on a link, a word or a control), only at the page's top, and only after a real sideways move; a vertical move
 * is the page's own scroll. Where nothing may move (reduced motion, Still) nothing is pulled: the names do
 * everything. Nothing runs when nothing moves: one animation frame at a time while the hand moves or the scroll
 * is settling, none after.
 */
const LAST = SCROLL_MAP.length - 1;
/** A sideways move this long (CSS px) is a pull; less is still a press. */
const SLOP = { mouse: 5, touch: 9 };
/** The hand's speed is read over its last moves, this far back (ms). */
const RECENT = 90;

interface Surface {
  /** CSS px a place. */
  scale: number;
  /** The live camera, which can go on the last of the way by itself once the scroll is seated (THE TAIL). */
  tail: boolean;
  /** World x (places) at the window's left edge when the scroll stands at `at`. */
  leftAt(at: number): number;
  /** Where the river's waterline stands in the window (CSS px from its top) with the scroll at `at`; 0 where the
   *  surface sees to the water itself. */
  water(at: number): number;
  /** Paint the scroll at `at`. */
  show(at: number): void;
  /** Settled on another place. */
  land(to: PageId): void;
  /** Back where it began, or called off. */
  drop(): void;
}

type Compose = typeof import('@/features/landscape/engine/compose');
let compose: Compose | null = null;
let composing: Promise<void> | null = null;
/** The camera's own rule, asked for once the engine is live (it is already in the browser: the engine holds it). */
export function warmCamera() {
  composing ??= import('@/features/landscape/engine/compose').then(
    (m) => {
      compose = m;
    },
    () => {
      composing = null;
    },
  );
}

/** A camera's rule from each place's own offset: one place a place, the offsets blended as the engine blends
 *  two framings (engine/compose.ts framingBlend). */
const blend = (offs: number[]) => (at: number) => {
  const k = Math.min(LAST - 1, Math.max(0, Math.floor(at)));
  const f = Math.min(1, Math.max(0, at - k));
  return at + offs[k]! + (offs[k + 1]! - offs[k]!) * f * f * (3 - 2 * f);
};

/** The live camera's rule in this window: CSS px a place, and the world x (places) at the window's left edge
 *  with the scroll at `at`. Null where it cannot be told. */
export function cameraRule(): { scale: number; leftAt(at: number): number } | null {
  const anchor = document.querySelector<HTMLElement>('.band-anchor');
  if (!anchor) return null;
  const box = { width: anchor.offsetWidth, height: anchor.offsetHeight };
  if (!(box.width > 0)) return null;
  let scale = Math.min(box.width, 1700);
  let offs: number[] | null = null;
  if (compose) {
    const frames = SCROLL_MAP.map((p) => compose!.framingAt(p.stretch, 'wide', box, 'strip'));
    scale = frames[0]!.scale;
    offs = frames.map((f, i) => f.worldLeft - i);
  } else offs = placeLefts()?.map((u, i) => u - i) ?? null;
  return offs ? { scale, leftAt: blend(offs) } : null;
}

/**
 * THE WATER. A place's page gives the painting its own amount of sky (styles/tokens.css: Home's is the tallest), and
 * the river's waterline lies a fixed share down that box (engine/compose.ts HERO.at). So from place to place the
 * water stands a little higher or lower in the window. Under the hand the painting is framed for the page it was
 * taken from: the band is carried to the next place's line as the scroll goes there, so nothing steps when its
 * page comes in. The band is only ever carried up (down would bare the window's top edge): where the next place
 * has more sky, the page comes in first and the band eases down to its line from there.
 */
const anchorHeight = () => document.querySelector<HTMLElement>('.band-anchor')?.offsetHeight ?? 0;
const waterShare = () => compose?.HERO.at ?? 0.66;

/** Each place's band height in this window (CSS px), by the pages' own tokens; null where they cannot be read. */
function bandHeights(now: number): number[] | null {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const heights = SCROLL_MAP.map((p) => {
    probe.style.height =
      `min(var(--band-target-${p.still}, var(--band-target)), ` +
      'var(--band-scale) * var(--band-above) / var(--band-water), ' +
      'var(--band-scale) * var(--band-below) / (1 + var(--band-extra) - var(--band-water)))';
    return probe.getBoundingClientRect().height;
  });
  probe.remove();
  return heights.every((h) => h > 0) && heights.some((h) => Math.abs(h - now) <= 1) ? heights : null;
}

/**
 * THE MIST at the painting's foot (styles/band.css .band__mist and its bank) is drawn from its place's sky: how far
 * down the mist begins, where the page's opening stands in it, how high its bank rises, each a share of that sky
 * (styles/tokens.css, by place). So it too goes from the page the scroll was taken from to the next place's as the
 * scroll goes there, and stands where that place's page will have it when the page comes in.
 */
interface Mist {
  flow: number;
  mist: number;
  open: number;
}
const MIST_VARS = ['--band-h', '--band-mist', '--band-sea', '--band-flow', '--open-mist'] as const;
/** Each place's mist shares, by the places' tokens; null where the places share one mist (or it is not read). */
function mistShares(): Mist[] | null {
  if (matchMedia('(forced-colors: active)').matches) return null;
  const css = getComputedStyle(document.documentElement);
  const num = (name: string) => parseFloat(css.getPropertyValue(name));
  const shared = { flow: num('--band-flow-at'), mist: num('--band-mist-at'), open: num('--open-mist-at') };
  if (!Object.values(shared).every(Number.isFinite)) return null;
  return SCROLL_MAP.map((p) => ({
    flow: num(`--band-flow-at-${p.still}`) || shared.flow,
    mist: num(`--band-mist-at-${p.still}`) || shared.mist,
    open: num(`--open-mist-at-${p.still}`) || shared.open,
  }));
}
const theMist = () => document.querySelector<HTMLElement>('.band__mist');
const clearMist = () => {
  const el = theMist();
  if (!el) return;
  for (const v of MIST_VARS) el.style.removeProperty(v);
  el.style.removeProperty('translate');
};

/**
 * THE PAPER over the painting's foot (styles/band.css --paper-wash-*) is laid by each place's page: how strong, and
 * from how far above its opening. Under the hand it is the painting's, not the words': one place's gives way to the
 * next's as the scroll goes there, each going into the mist with the distance as the words do, so the page that
 * comes in finds its own paper laid.
 */
interface Wash {
  paint: string;
  rise: string;
}
function washes(): Wash[] | null {
  const css = getComputedStyle(document.documentElement);
  const has = (name: string) => css.getPropertyValue(name).trim() !== '';
  if (!has('--paper-wash')) return null;
  return SCROLL_MAP.map((p) => ({
    paint: has(`--paper-wash-${p.still}`) ? `var(--paper-wash-${p.still})` : 'var(--paper-wash)',
    rise: has(`--paper-wash-rise-${p.still}`) ? `var(--paper-wash-rise-${p.still})` : 'var(--paper-wash-rise)',
  }));
}
const WASH_VARS = ['a', 'b'].flatMap((s) => ['', '-top', '-ink'].map((k) => `--pull-wash-${s}${k}`));
const clearWash = () => {
  const html = document.documentElement;
  html.classList.remove('is-washing');
  for (const v of WASH_VARS) html.style.removeProperty(v);
};

/** How much of the page's ink is left with the painting `d` places from its place: into the mist by half-way. */
const inkAt = (d: number) => {
  const away = Math.min(1, Math.abs(d) / 0.5);
  return 1 - 0.72 * away * away * (3 - 2 * away);
};

const theBand = () => document.querySelector<HTMLElement>('.band');
/**
 * The band's own sideways rest (CSS px): a pointer lying on the painting gives it a hair west (styles/band.css).
 * Read as settled: a hand that takes the painting while it is still easing there has it where it was going, so the
 * page that comes finds the band at rest and nothing is left to ease under it.
 */
const bandRest = () => {
  const band = theBand();
  if (!band) return 0;
  const was = band.style.transition;
  band.style.transition = 'none';
  const x = parseFloat(getComputedStyle(band).translate) || 0;
  band.style.transition = was;
  return x;
};
/** The band where the hand has it: sideways past the scroll's west end, and up to the next place's waterline. */
const setBand = (x: number, y = 0) => {
  const band = theBand();
  if (band) band.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
};

/** The page is in and the stage is framed for it: the band starts where the water stood and eases to its own
 *  line. One translate on its own layer, a few hundred milliseconds, then nothing. */
function easeWater(from: number, x: number) {
  const band = theBand();
  const dy = from - anchorHeight() * waterShare();
  if (!band || !(from > 0) || Math.abs(dy) < 1 || typeof band.animate !== 'function') return;
  band.animate([{ translate: `${x.toFixed(2)}px ${dy.toFixed(2)}px`, offset: 0 }], {
    duration: 460,
    easing: 'cubic-bezier(.2, .7, .1, 1)',
  });
}

/** The live stage: the engine's camera under the hand. */
function engineSurface(land: LandscapeHandle, origin: number, base: number): Surface | null {
  const anchor = document.querySelector<HTMLElement>('.band-anchor');
  if (!anchor) return null;
  const box = { width: anchor.offsetWidth, height: anchor.offsetHeight };
  const rule = cameraRule();
  if (!rule) return null;
  const { scale } = rule;
  const share = waterShare();
  const heights = bandHeights(box.height);
  const here = heights?.[origin] ?? box.height;
  /** Between which two places the scroll stands at `at`, and how far from the first (eased as framings blend). */
  const leg = (at: number): [number, number] => {
    const a = Math.min(LAST, Math.max(0, at));
    const k = Math.min(LAST - 1, Math.floor(a));
    const f = a - k;
    return [k, f * f * (3 - 2 * f)];
  };
  /** How far the band is carried up (CSS px, never down) with the scroll at `at`. */
  const rise = (at: number) => {
    if (!heights) return 0;
    const [k, w] = leg(at);
    const h = heights[k]! + (heights[k + 1]! - heights[k]!) * w;
    return Math.min(0, (h - here) * share);
  };
  // The mist: each place's, in CSS px, and where the band will stand when that place's page comes in (up, where it
  // then eases down to the place's line: easeWater).
  const shares = heights ? mistShares() : null;
  const extra = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--band-extra')) || 0;
  const mists =
    heights && shares
      ? heights.map((h, i) => ({
          h,
          mist: shares[i]!.mist * h,
          sea: extra * h,
          flow: shares[i]!.flow * h,
          open: shares[i]!.open * h,
          from: Math.min(0, (here - h) * share),
        }))
      : null;
  const mistEl = theMist();
  // (the places share one sky here, a short window: the mist has nowhere to go)
  const one =
    !mists || mists.every((m) => ['h', 'mist', 'flow', 'open'].every((k) => m[k as 'h'] === mists[0]![k as 'h']));
  const mistAt = (at: number) => {
    if (one || !mistEl) return;
    const [k, w] = leg(at);
    const a = mists![k]!;
    const b = mists![k + 1]!;
    const mix = (p: number, q: number) => (p + (q - p) * w).toFixed(2) + 'px';
    mistEl.style.setProperty('--band-h', mix(a.h, b.h));
    mistEl.style.setProperty('--band-mist', mix(a.mist, b.mist));
    mistEl.style.setProperty('--band-sea', mix(a.sea, b.sea));
    mistEl.style.setProperty('--band-flow', mix(a.flow, b.flow));
    mistEl.style.setProperty('--open-mist', mix(a.open, b.open));
    // (in the band's own frame: the band is carried up by `rise`, the mist stands where the next page will have it)
    const y = a.from + (b.from - a.from) * w - rise(at);
    mistEl.style.translate = `0 ${y.toFixed(2)}px`;
  };
  const wash = mists ? washes() : null;
  const html = document.documentElement;
  let washed = -1; // (the leg whose two papers are laid)
  const washAt = (at: number) => {
    if (!wash) return;
    const [k, w] = leg(at);
    const a = Math.min(LAST, Math.max(0, at));
    const lay = (side: 'a' | 'b', i: number, ink: number) => {
      if (washed !== k) {
        html.style.setProperty(`--pull-wash-${side}`, wash[i]!.paint);
        html.style.setProperty(`--pull-wash-${side}-top`, `calc(${mists![i]!.flow.toFixed(2)}px - ${wash[i]!.rise})`);
      }
      html.style.setProperty(`--pull-wash-${side}-ink`, ink.toFixed(3));
    };
    lay('a', k, (1 - w) * inkAt(a - k));
    lay('b', k + 1, w * inkAt(k + 1 - a));
    washed = k;
    html.classList.add('is-washing');
  };
  return {
    scale,
    tail: true,
    leftAt: rule.leftAt,
    water: (at) => box.height * share + rise(at),
    show(at) {
      // (the engine paints from Home on east: west of Home the whole band gives instead, onto the blank paper
      // the scroll begins with)
      const on = Math.min(LAST + MOST_GIVE, Math.max(0, at));
      land.hold(on);
      setBand(base - (at - on) * scale, rise(at));
      mistAt(at);
      washAt(at);
    },
    // (settled on a place: the band keeps its line until that place's page is in)
    land() {},
    drop() {},
  };
}

/** The still's strip, where the engine does not run. */
function stripSurface(from: PageId, base: number): Surface | null {
  const strip = gripStrip(from);
  if (!strip) return null;
  return {
    scale: strip.scale,
    tail: false,
    leftAt: strip.leftAt,
    // (the strip finds the new page's waterline by itself: styles/band.css)
    water: () => 0,
    show(at) {
      setBand(base - strip.show(at) * strip.scale);
    },
    land: strip.land,
    drop: strip.drop,
  };
}

interface Options {
  /** Is a page change already under way (a pressed name)? Then nothing is taken. */
  busy(): boolean;
  /** The scroll has settled on another place: bring its page. */
  arrive(place: (typeof SCROLL_MAP)[number]): void;
  /** The hand is on the painting and may go either way: have the neighbours ready. */
  ahead(stretch: number): void;
}

export interface Pull {
  /** A page is in (however it came): the scroll rests on its place. */
  seat(): void;
  /** A name was pressed, or nothing may move: whatever the hand had is let go at once. */
  cancel(): void;
  unbind(): void;
}

export function bindPull({ busy, arrive, ahead }: Options): Pull {
  const html = document.documentElement;
  let scroll: Scroll = rest(0, LAST);
  let origin = -1; // the place of the page on show (0..5), or -1 where there is no pull (a case, a note, the 404)
  let surface: Surface | null = null;
  let raf = 0;
  let clock = 0;
  let arriving = false;
  let base = 0; // the band's sideways rest when it was taken (CSS px)
  let water = 0; // where a pull that brings a page left the river's waterline (CSS px down the window)
  let shown = 0; // where the painting was last shown (places)
  let tail: { at: number; to: number; scale: number; clock: number; raf: number } | null = null;
  let late: ReturnType<typeof setTimeout> | 0 = 0;
  // A page's own view along its place (features/landscape/ride.ts) stays whole under the hand. Let go for another
  // place, it is given up as the scroll runs there, so the painting arrives on that place's own view; let go for
  // its own place, it is whole again by the time the scroll is back.
  let keep = 1;
  let fade: { from: number; goal: number; keep: number } | null = null;
  // the hand
  let pointer: { id: number; x: number; y: number; touch: boolean; grip: HTMLElement } | null = null;
  let grabbed: { x: number; left: number; at: number } | null = null;
  let moves: { t: number; x: number }[] = [];

  const page = () => (origin >= 0 ? SCROLL_MAP[origin]! : null);
  const here = () => {
    const main = currentMain();
    const stretch = Number(main?.dataset.stretch);
    const place = SCROLL_MAP.find((p) => p.still === main?.dataset.page);
    return place && place.stretch === stretch ? stretch : -1;
  };

  const paint = (at = scroll.at) => {
    shown = at;
    if (fade) {
      const span = fade.goal - fade.from;
      const gone = span ? Math.min(1, Math.max(0, (at - fade.from) / span)) : 1;
      keep = fade.keep + ((fade.goal === origin ? 1 : 0) - fade.keep) * gone;
      keepRide(keep);
    }
    surface?.show(at);
    showMark(at);
    // (the place's name goes with its place, and the next place's comes in with the painting)
    if (surface) rideTitles(at, surface.leftAt, surface.scale);
    // (the page's own words go into the mist as the painting leaves their place)
    html.style.setProperty('--pull-ink', inkAt(at - origin).toFixed(3));
    html.style.setProperty('--pull-at', at.toFixed(4));
  };

  /**
   * THE TAIL. The law puts the scroll exactly on its place once it is close and slow (scroll-law.ts NEAR, SLOW),
   * which on a laptop can be a few pixels short of it, and the page comes at that moment. The painting is not
   * snapped those pixels: the camera goes on the last of the way as it was going, eased out over a few frames,
   * while the page comes in under it. Then nothing runs.
   */
  const TAIL_MS = 60;
  const endTail = (seat = false) => {
    const t = tail;
    if (!t) return;
    tail = null;
    cancelAnimationFrame(t.raf);
    if (seat) landscape.get()?.hold(t.to);
    if (html.dataset.pull === 'seating') delete html.dataset.pull;
  };
  const tailStep = (now: number) => {
    const t = tail;
    if (!t) return;
    t.at = t.to + (t.at - t.to) * Math.exp(-(t.clock ? now - t.clock : 1000 / 60) / TAIL_MS);
    t.clock = now;
    if (Math.abs(t.at - t.to) * t.scale < 0.2) return endTail(true);
    landscape.get()?.hold(t.at);
    t.raf = requestAnimationFrame(tailStep);
  };

  /** `kept`: a new page has come under the painting, which stays exactly where the hand left it. */
  const clear = (kept = false) => {
    const band = theBand();
    clearMist();
    clearWash();
    // The band goes back to the page's own line at once, while nothing eases; only its sideways rest under a
    // pointer is eased, by the styles, once the pull is over.
    const held = !!band?.style.translate;
    if (held) {
      setBand(base);
      void getComputedStyle(band!).translate;
    }
    html.classList.remove('is-pulling', 'is-gripped');
    restTitles();
    html.style.removeProperty('--pull-ink');
    html.style.removeProperty('--pull-at');
    delete html.dataset.pull;
    // (the page on show has its whole view again; a page that left took its view with it)
    fade = null;
    keep = 1;
    keepRide(1);
    if (held) {
      void getComputedStyle(band!).translate;
      // (the band's rest under a pointer is the pointer's: it is the stylesheet's again when the pointer next moves,
      // never by itself as the page arrives)
      const free = () => band!.style.removeProperty('translate');
      if (kept) document.addEventListener('pointermove', free, { once: true, passive: true });
      else free();
    }
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clock = 0;
  };

  /** Everything back as it was: the page on show keeps its painting. */
  const drop = () => {
    stop();
    surface?.drop();
    surface = null;
    scroll = rest(origin < 0 ? 0 : origin, LAST);
    grabbed = null;
    restMark();
    clear();
  };

  const finish = () => {
    stop();
    const to = scroll.at;
    if (to === origin || origin < 0) return drop();
    // Settled on another place: its page comes, and the painting stays exactly where it is.
    const place = SCROLL_MAP[to]!;
    arriving = true;
    // (nothing of the old page's own view is left: seated a hair short, the last of it goes here)
    fade = null;
    keep = 0;
    keepRide(0);
    water = surface?.water(to) ?? 0;
    // (the name of the place it settled on stands on its line: the page that comes finds it there)
    if (surface) rideTitles(to, surface.leftAt, surface.scale);
    surface?.land(place.still);
    surface = null;
    grabbed = null;
    html.classList.remove('is-gripped');
    html.dataset.pull = 'arriving';
    // (a page that never comes: the painting is given back to the page still on show)
    late = setTimeout(seat, 8000);
    arrive(place);
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = clock ? now - clock : 1000 / 60;
    if (scroll.mode === 'free') {
      scroll = advance(scroll, clock ? dt / 1000 : 0);
      clock = now;
    }
    if (scroll.mode === 'rest' && surface?.tail && Math.abs(shown - scroll.at) * surface.scale > 0.5) {
      // (seated a few pixels short: the painting goes on the last of the way by itself, the page comes now)
      const to = scroll.at;
      tail = { at: to + (shown - to) * Math.exp(-dt / TAIL_MS), to, scale: surface.scale, clock: now, raf: 0 };
      paint(tail.at);
      tail.raf = requestAnimationFrame(tailStep);
      return finish();
    }
    paint();
    if (scroll.mode === 'rest') return finish();
    if (scroll.mode === 'free') raf = requestAnimationFrame(frame);
  };
  const ask = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const begin = (x: number): boolean => {
    const from = page();
    if (!from || arriving || busy() || quiet()) return false;
    endTail(true);
    if (!surface) {
      const land = landscape.get();
      base = bandRest();
      surface = canPan(land) ? engineSurface(land!, origin, base) : stripSurface(from.still, base);
      if (!surface) {
        warmFlight(); // (a hand before the strip has come: it is there for the next one)
        return false;
      }
    }
    scroll = hold(scroll);
    grabbed = { x, left: surface.leftAt(scroll.at), at: scroll.at };
    fade = null;
    stop();
    html.classList.add('is-pulling', 'is-gripped');
    html.dataset.pull = 'held';
    return true;
  };

  /** The hand's speed as it lets go at `now`, by the events' own times: a busy frame that delivers a few moves
   *  at once must not read as a hand that stood still. */
  const speed = (now: number) => {
    const recent = moves.filter((m) => now - m.t <= RECENT);
    const a = recent[0];
    const b = recent[recent.length - 1];
    if (!surface || !a || !b || b.t - a.t < 8) return 0;
    // (the hand's px a second, as places a second: the paper goes the way the hand goes, the position the other;
    // two places stand further apart in the world on some legs, so the camera's own slope turns one into the other)
    const world = -((b.x - a.x) / ((b.t - a.t) / 1000)) / surface.scale;
    const at = Math.min(LAST, Math.max(0, scroll.at));
    const slope = (surface.leftAt(Math.min(LAST, at + 0.02)) - surface.leftAt(Math.max(0, at - 0.02))) / 0.04;
    return world / Math.max(0.25, slope || 1);
  };

  const letGo = (thrown: number) => {
    if (!grabbed) return;
    const travel = Math.abs(scroll.at - grabbed.at);
    grabbed = null;
    html.classList.remove('is-gripped');
    html.dataset.pull = 'free';
    scroll = release(scroll, thrown, travel);
    fade = { from: scroll.at, goal: heading(scroll), keep };
    ahead(heading(scroll));
    clock = 0;
    ask();
  };

  const onDown = (e: PointerEvent) => {
    if (pointer || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const grip = e.target instanceof Element ? e.target.closest<HTMLElement>('.band-grip') : null;
    if (!grip || origin < 0 || arriving || busy() || quiet() || scrollY > 4) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', grip };
    moves = [{ t: e.timeStamp, x: e.clientX }];
    const land = landscape.get();
    if (canPan(land)) {
      warmCamera();
      ahead(origin);
    } else warmFlight();
    // (a hand on a scroll that is still running catches it where it is)
    if (scroll.mode === 'free' && begin(e.clientX)) {
      try {
        grip.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer is gone already */
      }
    }
  };

  const onMove = (e: PointerEvent) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    if (!grabbed) {
      const dx = e.clientX - pointer.x;
      const dy = e.clientY - pointer.y;
      const slop = pointer.touch ? SLOP.touch : SLOP.mouse;
      if (Math.abs(dy) > slop && Math.abs(dy) >= Math.abs(dx)) {
        pointer = null; // (the page's own scroll, or nothing)
        return;
      }
      if (Math.abs(dx) < slop || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      if (!begin(e.clientX)) {
        pointer = null;
        return;
      }
      try {
        pointer.grip.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer is gone already */
      }
    }
    if (!grabbed || !surface) return;
    moves.push({ t: e.timeStamp, x: e.clientX });
    if (moves.length > 12) moves.shift();
    const left = grabbed.left - (e.clientX - grabbed.x) / surface.scale;
    scroll = pullTo(scroll, positionFor(surface.leftAt, left, LAST));
    ask();
  };

  const onUp = (e: PointerEvent) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const cancelled = e.type === 'pointercancel';
    pointer = null;
    if (grabbed) letGo(cancelled ? 0 : speed(e.timeStamp));
  };

  const onResize = () => {
    // (the window changed under a pull: the camera's numbers are stale)
    if (surface && !arriving) drop();
  };

  function seat() {
    if (late) clearTimeout(late);
    late = 0;
    stop();
    pointer = null;
    grabbed = null;
    surface?.drop();
    surface = null;
    const was = origin;
    origin = here();
    const came = arriving && origin !== was;
    // (the painting goes on the last of its way under the new page; anything else puts it on its place now)
    if (!came || quiet()) endTail(true);
    if (arriving && !came && origin >= 0) {
      // (its page never came: the painting goes back to the page on show)
      dropGrip();
      const land = landscape.get();
      if (canPan(land)) land!.hold(origin);
    }
    const line = came && !quiet() ? water : 0;
    water = 0;
    arriving = false;
    scroll = rest(origin < 0 ? 0 : origin, LAST);
    restMark();
    clear(came);
    if (tail) html.dataset.pull = 'seating';
    if (line) easeWater(line, base);
  }

  const cancel = () => {
    if (arriving) return;
    endTail(true);
    pointer = null;
    if (!surface && scroll.mode === 'rest') return;
    scroll = settled(scroll);
    dropGrip();
    drop();
    if (quiet()) {
      cutMark();
      cutTitles();
    }
  };

  origin = here();
  scroll = rest(origin < 0 ? 0 : origin, LAST);
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointercancel', onUp, { passive: true });
  addEventListener('resize', onResize, { passive: true });
  return {
    seat,
    cancel,
    unbind() {
      cancel();
      stop();
      endTail();
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      removeEventListener('resize', onResize);
    },
  };
}
