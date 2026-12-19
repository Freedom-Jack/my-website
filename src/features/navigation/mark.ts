import { SCROLL_MAP } from '@/features/landscape/places';

/**
 * The header's mark as the pointer of the scroll: one stroke that stands under the name of the place in the
 * window. At rest it is the current name's own stroke (styles/shell.css), drawn by the stylesheet with nothing
 * measured. While the painting moves (under the hand, or on a pressed name's travel) this one stroke takes its
 * place and goes between the six names in step with the painting; when the painting has settled it hands back.
 * Its boxes are measured once per move, never while nothing moves.
 */
interface Box {
  x: number;
  w: number;
  y: number;
}

let boxes: Box[] | null = null;
let moving: Animation | null = null;
let after: (() => void) | null = null;

const root = () => document.documentElement;
const mark = () => document.querySelector<HTMLElement>('.site-nav__mark');

function measure(): Box[] | null {
  const nav = document.querySelector<HTMLElement>('.site-nav');
  if (!nav) return null;
  const frame = nav.getBoundingClientRect();
  const out: Box[] = [];
  for (const place of SCROLL_MAP) {
    const link = nav.querySelector<HTMLElement>(`a[href="${place.href}"]`);
    const word = link?.querySelector<HTMLElement>('.site-nav__word');
    if (!link) return null;
    // (a small phone shows the seal alone for Home: the stroke stands under the seal)
    const lettered = word && word.offsetWidth > 0;
    const r = (lettered ? word : link).getBoundingClientRect();
    const w = lettered ? r.width : Math.min(19, r.width);
    out.push({
      x: r.left + (r.width - w) / 2 - frame.left,
      w,
      y: (lettered ? r.bottom + 4 : r.top + r.height / 2 + 16) - frame.top,
    });
  }
  return out;
}

function boxAt(at: number): Box | null {
  boxes ??= measure();
  if (!boxes) return null;
  const last = boxes.length - 1;
  const k = Math.min(last - 1, Math.max(0, Math.floor(at)));
  const f = at - k; // (past an end the stroke gives with the paper)
  const a = boxes[k]!;
  const b = boxes[k + 1]!;
  const mix = (p: number, q: number) => p + (q - p) * f;
  return { x: mix(a.x, b.x), w: Math.max(4, mix(a.w, b.w)), y: mix(a.y, b.y) };
}

const lay = (el: HTMLElement, b: Box) => {
  el.style.translate = `${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`;
  el.style.width = `${b.w.toFixed(2)}px`;
};
const frame = (b: Box) => ({ translate: `${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`, width: `${b.w.toFixed(2)}px` });

/** Whatever still runs on the stroke is called off: its own box is the one laid on it. */
function still(el: HTMLElement) {
  moving = null;
  after = null;
  for (const a of el.getAnimations?.() ?? []) a.cancel();
}

/** The stroke stands where the scroll is: `at` in places, a whole number under a name. */
export function showMark(at: number) {
  const el = mark();
  const b = el && boxAt(at);
  if (!el || !b) return;
  still(el);
  lay(el, b);
  root().classList.add('is-marking');
}

/** A pressed name, Back or Forward: the stroke goes from one name to the other in the painting's own time. */
export function travelMark(from: number, to: number, ms: number, easing = 'cubic-bezier(.215, .61, .355, 1)') {
  const el = mark();
  const last = SCROLL_MAP.length - 1;
  if (!el || from === to || from < 0 || to < 0 || from > last || to > last || typeof el.animate !== 'function') return;
  boxes = null;
  // (a second press mid-way: from where the stroke is now)
  const now = moving ? getComputedStyle(el) : null;
  const a = now ? { translate: now.translate, width: now.width } : boxAt(from) && frame(boxAt(from)!);
  const b = boxAt(to);
  if (!a || !b) return;
  still(el);
  // (the stroke's own box is laid at the end first: the animation only carries it there and, once done, holds
  // nothing, so a later pull lays the stroke where the scroll is)
  lay(el, b);
  root().classList.add('is-marking');
  const run = el.animate([a, frame(b)], { duration: Math.max(0, ms), easing });
  moving = run;
  void run.finished.then(
    () => {
      if (moving !== run) return;
      moving = null;
      const then = after;
      after = null;
      then?.();
    },
    () => {},
  );
}

/** The painting has settled and the page is in: the current name's own stroke is the mark again. */
export function restMark() {
  const done = () => {
    root().classList.remove('is-marking');
    boxes = null;
  };
  if (moving) after = done;
  else done();
}

/** Nothing may move (reduced motion, Still): the stroke is simply under the current name. */
export function cutMark() {
  const el = mark();
  if (el) still(el);
  else {
    moving = null;
    after = null;
  }
  root().classList.remove('is-marking');
  boxes = null;
}
