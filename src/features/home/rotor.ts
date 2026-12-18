/**
 * The revolving lantern's law of motion, and the geometry of its drum. Pure: no DOM, no clock of its own.
 *
 * The drum is a prism of `sides` flat panels turning on one pivot. Its angle is counted in panels (`at`: a whole
 * number is a panel facing the reader, panel 0 first, the next one to its right), its speed in panels a second.
 *
 *   held   the hand has the paper: the angle is whatever keeps the grabbed point under the finger (`follow`)
 *   free   let go: the speed it had is kept and the pivot's friction takes it down. Where that friction would
 *          leave it decides the panel it reaches (`goal`); that panel's notch catches the drum as it comes within
 *          half a panel and seats it. The notches it passes on the way are skipped, as a catch skips at speed.
 *   seek   a key or a press named a panel: a damped spring carries it there
 *   rest   exactly on a panel, speed zero. Nothing is left to run.
 *
 * Time moves in fixed steps (STEP), whatever the screen's rate: a frame only says how many steps are due, so the
 * same fling comes to rest on the same panel at 30, 60, 120 and 240 Hz.
 */
export type Rotor = {
  /** Angle in panels. A whole number faces a panel to the reader. Not wrapped: panel = at mod sides. */
  at: number;
  /** Panels a second. */
  speed: number;
  mode: 'rest' | 'held' | 'free' | 'seek';
  /** The panel it is going to: a seek's, or the notch a free drum will be caught by (unwrapped, like `at`). */
  goal: number;
  /** Time owed to the next whole step, in seconds. */
  owed: number;
};

/** One step of the law, in seconds. */
export const STEP = 1 / 240;
/** A frame longer than this (a hidden tab coming back) is cut to it. */
export const LONGEST_FRAME = 0.1;
/** The fastest a hand may throw it, in panels a second: a throw at this speed runs about seven panels. */
export const FASTEST = 12;
/**
 * A throw carries the drum no further than the hand's own turn of it earns: a flick that moved the paper a
 * finger's width goes one panel on or two, however quick it was; a long pull may send it most of the way round.
 * In panels: what any flick may run, and what each panel turned in the hand adds.
 */
const FLICK = 0.6;
const FOLLOW_THROUGH = 0.9;

/**
 * The pivot's friction while it spins: one part grows with the speed (1/s), one is the same at any speed
 * (panels/s²), which is what stops a drum in a finite time instead of letting it creep.
 */
const SPIN_DRAG = 1.2;
const RUB = 2;
/** The notch: how hard a panel pulls the drum to itself (1/s²), within half a panel on each side. */
const NOTCH = 140;
/** Friction in the notch (1/s): just under critical, so the drum seats without ringing. */
const SEAT_DRAG = 2 * Math.sqrt(NOTCH) * 0.95;
const REACH = 0.52;
/** A seek's spring (1/s²), a little under critical damping, so it arrives without ringing. */
const SEEK = 190;
const SEEK_DRAG = 2 * Math.sqrt(SEEK) * 0.92;
/** Close and slow enough to count as arrived: the drum is then put exactly on the panel. */
const NEAR = 0.003;
const SLOW = 0.03;

export const rest = (at = 0): Rotor => ({ at, speed: 0, mode: 'rest', goal: at, owed: 0 });

/** The panel nearest the reader. Half-way goes to the lower one, so a drum never hangs on a ridge. */
export const nearest = (at: number) => 0 - Math.round(-at);

/** A panel's number on a drum of `sides`, from an unwrapped angle. */
export const panelOf = (at: number, sides: number) => ((nearest(at) % sides) + sides) % sides;

/**
 * The energy of a drum let go: its motion's, and what the notch it is going to holds (level ground outside the
 * notch's reach). It can only fall while no hand is on it.
 */
export function energy(rotor: Rotor): number {
  const off = Math.min(Math.abs(rotor.at - rotor.goal), REACH);
  return 0.5 * rotor.speed * rotor.speed + 0.5 * NOTCH * off * off;
}

function tick(rotor: Rotor): Rotor {
  let { at, speed } = rotor;
  const home = rotor.goal;
  const seeking = rotor.mode === 'seek';
  // In the notch's reach, or stopped short of it by a hair: the notch has it.
  const caught = Math.abs(at - home) <= REACH || speed === 0;
  // Friction first, exactly (it can slow the drum to a stop, never turn it round); then the pull; then the move.
  if (seeking || caught) speed *= Math.exp(-(seeking ? SEEK_DRAG : SEAT_DRAG) * STEP);
  else {
    const way = Math.sign(speed);
    const slowed = (speed + (way * RUB) / SPIN_DRAG) * Math.exp(-SPIN_DRAG * STEP) - (way * RUB) / SPIN_DRAG;
    speed = Math.sign(slowed) === way ? slowed : 0;
  }
  speed += -(seeking ? SEEK : caught ? NOTCH : 0) * (at - home) * STEP;
  at += speed * STEP;
  if (Math.abs(at - home) < NEAR && Math.abs(speed) < SLOW) return rest(home);
  return { ...rotor, at, speed };
}

/** How far the pivot's friction alone lets a throw of `speed` run, in panels. */
export function coast(speed: number): number {
  const fast = Math.abs(speed);
  return Math.sign(speed) * (fast / SPIN_DRAG - (RUB / SPIN_DRAG ** 2) * Math.log1p((SPIN_DRAG * fast) / RUB));
}

/** Move the clock on by one frame of `seconds`. A drum at rest or in the hand is returned as it is. */
export function advance(rotor: Rotor, seconds: number): Rotor {
  if (rotor.mode === 'rest' || rotor.mode === 'held') return rotor;
  let next = rotor;
  let owed = rotor.owed + Math.min(Math.max(seconds, 0), LONGEST_FRAME);
  while (owed >= STEP && next.mode !== 'rest') {
    next = tick(next);
    owed -= STEP;
  }
  return next.mode === 'rest' ? next : { ...next, owed };
}

/** The hand takes the paper. */
export const hold = (rotor: Rotor): Rotor => ({ ...rotor, speed: 0, mode: 'held', owed: 0 });

/** The hand moves it. */
export const turnTo = (rotor: Rotor, at: number): Rotor => (Number.isFinite(at) ? { ...rotor, at } : rotor);

/** The speed whose throw runs `distance` panels: `coast`, the other way round. */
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

/** The fastest a hand that turned the drum by `travel` panels may let it go. */
export const throwLimit = (travel: number) =>
  Number.isFinite(travel) ? Math.abs(speedFor(FLICK + FOLLOW_THROUGH * Math.abs(travel))) : FASTEST;

/**
 * The hand lets go at `speed` (panels a second), having turned the drum by `travel` panels while it held it
 * (left out: a throw bound by nothing but the drum's own top speed).
 */
export function release(rotor: Rotor, speed: number, travel = Infinity): Rotor {
  const most = throwLimit(travel);
  const thrown = Number.isFinite(speed) ? Math.max(-most, Math.min(most, speed)) : 0;
  const goal = nearest(rotor.at + coast(thrown));
  if (goal === rotor.at && thrown === 0) return rest(goal);
  return { ...rotor, speed: thrown, mode: 'free', goal, owed: 0 };
}

/** Turn to a panel by the shorter way round. Starts from wherever the drum is, with the speed it has. */
export function seek(rotor: Rotor, panel: number, sides: number): Rotor {
  const from = rotor.mode === 'seek' ? rotor.goal : rotor.at;
  let by = (((panel - from) % sides) + sides) % sides;
  if (by > sides / 2) by -= sides;
  const goal = Math.round(from + by);
  if (rotor.mode === 'rest' && goal === rotor.at) return rotor;
  return { ...rotor, mode: 'seek', goal, owed: rotor.mode === 'seek' ? rotor.owed : 0 };
}

/** One panel on (or back) from where it is going. */
export function nudge(rotor: Rotor, by: 1 | -1): Rotor {
  const from = rotor.mode === 'seek' ? rotor.goal : nearest(rotor.at);
  return { ...rotor, mode: 'seek', goal: from + by, owed: rotor.mode === 'seek' ? rotor.owed : 0 };
}

/** Where it will be when nothing moves: at once, for a reader who has asked for no motion. */
export function settled(rotor: Rotor): Rotor {
  return rest(rotor.mode === 'seek' ? rotor.goal : nearest(rotor.at));
}

/** The panel it is on, or on its way to. */
export const heading = (rotor: Rotor) => (rotor.mode === 'held' ? nearest(rotor.at) : rotor.goal);

// ---------------------------------------------------------------------------------------------------------------
// The drum, seen from above. x runs to the reader's right and z toward the reader; the eye stands on the axis at
// z = eye, and a point (x, z) is seen at x * eye / (eye - z) on the picture plane through the pivot (which is how
// CSS `perspective` draws it). Lengths are in panel widths.
// ---------------------------------------------------------------------------------------------------------------

/** Pivot to a panel's middle, for a panel one unit wide. */
export const apothem = (sides: number) => 1 / (2 * Math.tan(Math.PI / sides));
/** Pivot to a rib. */
export const circumradius = (sides: number) => 1 / (2 * Math.sin(Math.PI / sides));

const TURN = 2 * Math.PI;

/** Where a point of the drum (at radius `r`, `angle` round from the reader, in radians) is seen. */
export const seen = (r: number, angle: number, eye: number) =>
  (r * Math.sin(angle) * eye) / (eye - r * Math.cos(angle));

/** The point of the paper under a finger: its radius, and its angle round the drum (radians, in the drum's own frame). */
export type Grip = { r: number; angle: number };

/**
 * The paper under the finger at picture-plane position `x`, on a drum of `sides` turned to `at`. A finger beside
 * the drum takes hold of its nearest rib.
 */
export function grab(x: number, at: number, sides: number, eye: number): Grip {
  const a = apothem(sides);
  const R = circumradius(sides);
  const step = TURN / sides;
  const turned = -at * step;
  let best: { x: number; z: number } | null = null;
  // The ray from the eye through the finger against each panel that faces the reader.
  for (let i = 0; i < sides; i++) {
    const mid = i * step + turned;
    const nx = Math.sin(mid);
    const nz = Math.cos(mid);
    // Panel's plane: nx * X + nz * Z = a. Ray: (X, Z) = (0, eye) + t * (x, -eye).
    const along = nx * x - nz * eye;
    if (along >= 0) continue; // seen from behind, or edge on
    const t = (a - nz * eye) / along;
    const hx = t * x;
    const hz = eye - t * eye;
    // Within the panel's width?
    const across = hx * nz - hz * nx;
    if (Math.abs(across) > 0.5 + 1e-9) continue;
    if (!best || hz > best.z) best = { x: hx, z: hz };
  }
  if (!best) {
    const side = x < 0 ? -1 : 1;
    // The rib that stands furthest out on that side.
    let rim = 0;
    let furthest = -Infinity;
    for (let i = 0; i < sides; i++) {
      const angle = (i + 0.5) * step + turned;
      const out = side * seen(R, angle, eye);
      if (Math.cos(angle) > -0.5 && out > furthest) {
        furthest = out;
        rim = angle;
      }
    }
    return { r: R, angle: rim - turned };
  }
  return { r: Math.hypot(best.x, best.z), angle: Math.atan2(best.x, best.z) - turned };
}

/**
 * The drum's angle (in panels) that puts the gripped paper under a finger at `x`. Past the drum's edge the paper
 * stays at the edge. `near` is the angle it had, to choose the same turn of the winding.
 */
export function follow(grip: Grip, x: number, sides: number, eye: number, near: number): number {
  const reach = (x * eye) / (grip.r * Math.hypot(eye, x));
  const facing = Math.asin(Math.max(-1, Math.min(1, reach))) - Math.atan2(x, eye);
  const step = TURN / sides;
  const at = -(facing - grip.angle) / step;
  return at + sides * Math.round((near - at) / sides);
}
