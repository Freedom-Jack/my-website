/**
 * The handscroll's law of motion while a hand has it and after it lets go. Pure: no DOM, no clock of its own.
 *
 * The scroll lies along one line. Its position is counted in places (`at`: a whole number is a place standing in
 * the window, Home 0 first, the next one east of it), its speed in places a second.
 *
 *   held   the hand has the paper: the position is whatever keeps the painted point under the finger. Past the
 *          first or the last place the paper gives a little and no more (`give`).
 *   free   let go: the speed it had is kept. Where friction alone would leave a throw of that speed decides the
 *          place it reaches (`goal`), and that place's notch has it from then on: one pull, damped so that it
 *          seats without ringing, softer for a place further off. The places it passes on the way are skipped,
 *          as a catch skips at speed. Beyond either end the end's own notch brings it back.
 *   rest   exactly on a place, speed zero. Nothing is left to run.
 *
 * Time moves in fixed steps (STEP), whatever the screen's rate: a frame only says how many steps are due, so the
 * same throw comes to rest on the same place at 30, 60, 120 and 240 Hz.
 */
export interface Scroll {
  /** Position in places. A whole number stands a place in the window. */
  at: number;
  /** Places a second. */
  speed: number;
  mode: 'rest' | 'held' | 'free';
  /** The place it is going to: the notch that has a free scroll. */
  goal: number;
  /** How hard that notch pulls (1/s²): softer for a throw that has further to go. */
  pull: number;
  /** The last place's number (the first is 0). */
  last: number;
  /** Time owed to the next whole step, in seconds. */
  owed: number;
}

/** One step of the law, in seconds. */
export const STEP = 1 / 240;
/** A frame longer than this (a hidden tab coming back) is cut to it. */
export const LONGEST_FRAME = 0.1;
/** The fastest a hand may throw it, in places a second: a throw at this speed runs about three places. */
export const FASTEST = 4;
/**
 * A throw carries the scroll no further than the hand's own pull of it earns: a flick that moved the paper a
 * finger's width goes one place on, however quick it was; a long pull may send it past a place.
 * In places: what any flick may run, and what each place pulled in the hand adds.
 */
const FLICK = 0.8;
const FOLLOW_THROUGH = 1.3;

/**
 * Friction, as a throw is reckoned: one part grows with the speed (1/s), one is the same at any speed
 * (places/s²), which is what stops a scroll in a finite length instead of letting it creep.
 */
const DRAG = 1;
const RUB = 0.25;
/** The notch: how hard a place one place off (or nearer) pulls the scroll to itself (1/s²). */
export const NOTCH = 140;
/** Past an end the hand's pull is taken at this share, and the paper never gives more than MOST_GIVE places. */
const END_SHARE = 0.55;
export const MOST_GIVE = 0.12;
/** Close and slow enough to count as arrived: the scroll is then put exactly on the place. */
const NEAR = 0.002;
const SLOW = 0.03;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const rest = (at: number, last: number): Scroll => {
  const place = clamp(Math.round(Number.isFinite(at) ? at : 0), 0, last);
  return { at: place, speed: 0, mode: 'rest', goal: place, pull: NOTCH, last, owed: 0 };
};

/** The place nearest the window, never off the scroll. Half-way goes to the lower one. */
export const nearest = (at: number, last: number) => clamp(0 - Math.round(-at), 0, last);

/**
 * Where the paper stands when the hand has pulled it to `wanted` (places): the same inside the scroll, and past
 * an end a soft give that never exceeds MOST_GIVE.
 */
export function give(wanted: number, last: number): number {
  if (!Number.isFinite(wanted)) return 0;
  const over = wanted < 0 ? -wanted : wanted > last ? wanted - last : 0;
  if (!over) return wanted;
  const pull = over * END_SHARE;
  const out = (MOST_GIVE * pull) / (MOST_GIVE + pull);
  return wanted < 0 ? -out : last + out;
}

/**
 * The energy of a scroll let go: its motion's, and what the notch it is going to holds. It can only fall while no
 * hand is on it.
 */
export function energy(s: Scroll): number {
  const off = s.at - s.goal;
  return 0.5 * s.speed * s.speed + 0.5 * s.pull * off * off;
}

function tick(s: Scroll): Scroll {
  let { at, speed } = s;
  // Friction first, exactly (critical: it seats without ringing); then the notch's pull; then the move.
  speed *= Math.exp(-2 * Math.sqrt(s.pull) * STEP);
  speed += -s.pull * (at - s.goal) * STEP;
  at += speed * STEP;
  if (Math.abs(at - s.goal) < NEAR && Math.abs(speed) < SLOW) return rest(s.goal, s.last);
  return { ...s, at, speed };
}

/** How far friction alone lets a throw of `speed` run, in places. */
export function coast(speed: number): number {
  if (Number.isNaN(speed)) return 0;
  const fast = Math.min(Math.abs(speed), 1e6);
  return Math.sign(speed) * (fast / DRAG - (RUB / DRAG ** 2) * Math.log1p((DRAG * fast) / RUB));
}

/** Move the clock on by one frame of `seconds`. A scroll at rest or in the hand is returned as it is. */
export function advance(s: Scroll, seconds: number): Scroll {
  if (s.mode !== 'free') return s;
  let next = s;
  let owed = s.owed + clamp(Number.isFinite(seconds) ? seconds : 0, 0, LONGEST_FRAME);
  // (a hair under a whole step still counts as one: 1/30 s is eight steps, not seven and a remainder)
  while (owed >= STEP - 1e-9 && next.mode === 'free') {
    next = tick(next);
    owed -= STEP;
  }
  return next.mode === 'free' ? { ...next, owed: Math.max(0, owed) } : next;
}

/** The hand takes the paper, wherever it is. */
export const hold = (s: Scroll): Scroll => ({ ...s, speed: 0, mode: 'held', owed: 0 });

/** The hand moves it: `wanted` is where the finger would have it. */
export const pullTo = (s: Scroll, wanted: number): Scroll =>
  Number.isFinite(wanted) ? { ...s, at: give(wanted, s.last), mode: 'held' } : s;

/** The speed whose throw runs `distance` places: `coast`, the other way round. */
export function speedFor(distance: number): number {
  const far = Math.abs(distance);
  let low = 0;
  let high = FASTEST;
  if (coast(high) <= far) return Math.sign(distance) * high;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (coast(mid) < far) low = mid;
    else high = mid;
  }
  return Math.sign(distance) * low;
}

/** The fastest a hand that pulled the scroll by `travel` places may let it go. */
export const throwLimit = (travel: number) =>
  Number.isFinite(travel) ? Math.abs(speedFor(FLICK + FOLLOW_THROUGH * Math.abs(travel))) : FASTEST;

/**
 * The hand lets go at `speed` (places a second), having pulled the scroll by `travel` places while it held it
 * (left out: a throw bound by nothing but the scroll's own top speed).
 */
export function release(s: Scroll, speed: number, travel = Infinity): Scroll {
  const most = throwLimit(travel);
  const thrown = Number.isFinite(speed) ? clamp(speed, -most, most) : 0;
  const goal = nearest(s.at + coast(thrown), s.last);
  if (goal === s.at && thrown === 0) return rest(goal, s.last);
  const pull = NOTCH / Math.max(1, Math.abs(goal - s.at));
  return { ...s, speed: thrown, mode: 'free', goal, pull, owed: 0 };
}

/** Where it will be when nothing moves: at once, for a reader who has asked for no motion. */
export const settled = (s: Scroll): Scroll => rest(s.mode === 'free' ? s.goal : nearest(s.at, s.last), s.last);

/** The place it is on, or on its way to. */
export const heading = (s: Scroll) => (s.mode === 'held' ? nearest(s.at, s.last) : s.goal);

/**
 * The position (places) at which a rising function `leftAt` (the world's x at the window's left edge, as the
 * painting's camera frames it) equals `left`. The hand's mapping: the painted point under a finger stays under it
 * when the position is `positionFor(leftAt, leftAt(from) - dx / scale)`. Outside the scroll the camera's rule is
 * carried on at one place a place, so a pull past an end is still a length the law can take (`give`).
 */
export function positionFor(leftAt: (at: number) => number, left: number, last: number): number {
  const west = leftAt(0);
  const east = leftAt(last);
  if (!Number.isFinite(left) || !Number.isFinite(west) || !Number.isFinite(east)) return 0;
  if (left <= west) return left - west;
  if (left >= east) return last + (left - east);
  let lo = 0;
  let hi = last;
  for (let i = 0; i < 48 && hi - lo > 1e-6; i++) {
    const mid = (lo + hi) / 2;
    if (leftAt(mid) < left) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
