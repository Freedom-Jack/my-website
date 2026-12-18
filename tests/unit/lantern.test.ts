import { describe, expect, it } from 'vitest';
import {
  FASTEST,
  coast,
  LONGEST_FRAME,
  STEP,
  advance,
  apothem,
  circumradius,
  energy,
  follow,
  grab,
  hold,
  nearest,
  nudge,
  panelOf,
  release,
  rest,
  seek,
  seen,
  settled,
  speedFor,
  throwLimit,
  turnTo,
  type Rotor,
} from '@/features/home/rotor';

const SIDES = 8;
const EYE = 9; // the eye's distance from the pivot, in panel widths

/** Run the drum at a screen's rate until it rests. Returns it, and how long that took. */
function run(start: Rotor, hz: number, limit = 30) {
  let rotor = start;
  let frames = 0;
  while (rotor.mode !== 'rest' && frames < limit * hz) {
    rotor = advance(rotor, 1 / hz);
    frames++;
  }
  return { rotor, seconds: frames / hz };
}

// A fixed spread of angles and speeds, no randomness: every case is the same on every run.
const angles = [0, 0.001, 0.25, 0.4999, 0.5, 0.5001, 0.75, 3.2, -0.5, -2.6, 7.5, 123.456, -41.9];
const speeds = [0, 0.01, -0.01, 0.8, -1.7, 3.9, -6, 11.5, -17, 24, -24, 400, -1e6];

describe('the lantern at rest', () => {
  it('comes to rest exactly on a panel from any angle and any speed', () => {
    for (const at of angles) {
      for (const speed of speeds) {
        const { rotor, seconds } = run(release(hold(rest(at)), speed), 60);
        expect(rotor.mode, `from ${at} at ${speed}`).toBe('rest');
        expect(Number.isInteger(rotor.at), `from ${at} at ${speed}: ${rotor.at}`).toBe(true);
        expect(rotor.speed).toBe(0);
        expect(seconds).toBeLessThan(12);
      }
    }
  });

  it('does not move, and asks for nothing, once it rests', () => {
    const still = rest(3);
    expect(advance(still, 1 / 60)).toBe(still);
    expect(advance(still, 10)).toBe(still);
    expect(release(hold(still), 0)).toEqual(still);
  });

  it('a drum let go half-way between two panels still finds one', () => {
    const { rotor } = run(release(hold(rest(2.5)), 0), 60);
    expect(rotor.at).toBe(2);
    expect(nearest(2.5)).toBe(2);
    expect(nearest(-2.5)).toBe(-3);
  });
});

describe('the lantern let go', () => {
  it('loses energy and never gains it', () => {
    for (const at of [0, 0.3, 0.5, -1.2]) {
      for (const speed of [0, 2, -5, 9, 24]) {
        let rotor = release(hold(rest(at)), speed);
        let before = energy(rotor);
        const first = before;
        let window = before;
        let steps = 0;
        while (rotor.mode !== 'rest' && steps < 240 * 30) {
          rotor = advance(rotor, STEP);
          steps++;
          const now = energy(rotor);
          // One step of the integrator may wobble by a hair; it may never climb.
          expect(now, `step ${steps} from ${at} at ${speed}`).toBeLessThanOrEqual(before * 1.004 + 1e-6);
          expect(now).toBeLessThanOrEqual(first * 1.004 + 1e-6);
          before = now;
          if (steps % 60 === 0) {
            expect(now).toBeLessThanOrEqual(window + 1e-9);
            window = now;
          }
        }
        expect(energy(rotor)).toBe(0);
      }
    }
  });

  it('carries on the way it was thrown, further for a harder throw', () => {
    const soft = run(release(hold(rest(0)), 3), 60).rotor.at;
    const hard = run(release(hold(rest(0)), 12), 60).rotor.at;
    const back = run(release(hold(rest(0)), -12), 60).rotor.at;
    expect(soft).toBeGreaterThanOrEqual(1);
    expect(soft).toBe(nearest(coast(3)));
    expect(hard).toBeGreaterThan(soft);
    expect(back).toBe(-hard);
  });

  it('settles into its panel without rolling back out of it', () => {
    for (const at of [0, 0.2, 0.45, -0.3]) {
      for (let speed = 0.25; speed <= FASTEST; speed += 0.25) {
        let rotor = release(hold(rest(at)), speed);
        let furthest = rotor.at;
        while (rotor.mode !== 'rest') {
          rotor = advance(rotor, 1 / 120);
          furthest = Math.max(furthest, rotor.at);
        }
        // (a weak throw from beside a panel is drawn back to it: that is the notch, not a roll back)
        if (rotor.at >= at + 0.5) expect(furthest - rotor.at, `from ${at} at ${speed}`).toBeLessThan(0.03);
      }
    }
  });

  it('a throw is never faster than the fastest', () => {
    expect(release(hold(rest(0)), 1e9).speed).toBe(FASTEST);
    expect(release(hold(rest(0)), -1e9).speed).toBe(-FASTEST);
    expect(release(hold(rest(0)), NaN).speed).toBe(0);
  });

  it('a small flick lands one panel on, or two, however quick the hand was', () => {
    // A finger's width of travel (95 px on a panel of 150 is some two thirds of a panel), let go in no time at all.
    for (const travel of [0.02, 0.2, 0.45, 0.65, 0.8, 1]) {
      for (const speed of [9, 20, 60, 1e6]) {
        for (const way of [1, -1]) {
          const flicked = release(turnTo(hold(rest(0)), way * travel), way * speed, travel);
          const end = run(flicked, 60).rotor.at * way;
          expect(end, `${travel} of a panel at ${speed}`).toBeGreaterThanOrEqual(1);
          expect(end, `${travel} of a panel at ${speed}`).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it('a longer pull may throw it further, and none past the drum\u2019s own top speed', () => {
    let last = 0;
    for (const travel of [0, 0.5, 1, 2, 3, 5, 20, 1e6]) {
      const most = throwLimit(travel);
      expect(most).toBeGreaterThanOrEqual(last);
      expect(most).toBeLessThanOrEqual(FASTEST);
      last = most;
    }
    expect(throwLimit(Infinity)).toBe(FASTEST);
    // A slow hand is not sped up, and a hand that stopped throws nothing.
    expect(release(hold(rest(0.3)), 1, 0.3).speed).toBe(1);
    expect(release(hold(rest(0.3)), 0, 0.3).speed).toBe(0);
    // The limit is the speed that runs just so far.
    for (const far of [0.6, 1.5, 3.3]) expect(coast(speedFor(far))).toBeCloseTo(far, 6);
    expect(speedFor(-1.5)).toBe(-speedFor(1.5));
  });

  it('rests on the same panel, at the same moment, at 30, 60, 120 and 240 Hz', () => {
    for (const at of [0, 0.37, -2.2]) {
      for (const speed of [1.3, -4.4, 9.7, 23]) {
        const ends = [30, 60, 120, 240].map((hz) => run(release(hold(rest(at)), speed), hz));
        const [slowest, ...others] = ends;
        for (const other of others) {
          expect(other.rotor.at).toBe(slowest.rotor.at);
          expect(Math.abs(other.seconds - slowest.seconds)).toBeLessThanOrEqual(1 / 30 + 1e-9);
        }
      }
    }
  });

  it('an uneven clock changes nothing either', () => {
    const even = run(release(hold(rest(0.2)), 8.5), 60).rotor.at;
    let rotor = release(hold(rest(0.2)), 8.5);
    const beats = [0.004, 0.031, 0.016, 0.0009, 0.05, 0.012];
    for (let i = 0; rotor.mode !== 'rest' && i < 5000; i++) rotor = advance(rotor, beats[i % beats.length]);
    expect(rotor.at).toBe(even);
  });

  it('a long pause is one long frame, not a leap', () => {
    const thrown = release(hold(rest(0)), 10);
    const after = advance(thrown, 60);
    expect(after.at).toBeLessThan(10 * LONGEST_FRAME + 1e-9);
    expect(advance(thrown, -5)).toEqual(thrown);
  });

  it('never holds a number that is not a number', () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      const thrown = run(release(turnTo(hold(rest(1)), bad), bad), 60).rotor;
      expect(Number.isInteger(thrown.at)).toBe(true);
      const frame = advance(release(hold(rest(0.4)), 3), bad);
      expect(Number.isFinite(frame.at) && Number.isFinite(frame.speed)).toBe(true);
    }
  });
});

describe('the lantern turned by a key or a press', () => {
  it('a step goes one panel and stops there, without passing it by more than a hair', () => {
    let rotor = nudge(rest(2), 1);
    let furthest = rotor.at;
    while (rotor.mode !== 'rest') {
      rotor = advance(rotor, 1 / 60);
      furthest = Math.max(furthest, rotor.at);
    }
    expect(rotor.at).toBe(3);
    expect(furthest).toBeLessThan(3.02);
    expect(run(nudge(rest(2), -1), 60).rotor.at).toBe(1);
  });

  it('steps add up while it is still turning', () => {
    let rotor = nudge(nudge(nudge(rest(0), 1), 1), 1);
    expect(rotor.goal).toBe(3);
    rotor = advance(rotor, 0.05);
    expect(run(nudge(rotor, -1), 120).rotor.at).toBe(2);
  });

  it('goes to a named panel by the shorter way round', () => {
    expect(run(seek(rest(0), 7, SIDES), 60).rotor.at).toBe(-1);
    expect(run(seek(rest(0), 3, SIDES), 60).rotor.at).toBe(3);
    expect(run(seek(rest(9), 0, SIDES), 60).rotor.at).toBe(8);
    expect(panelOf(-1, SIDES)).toBe(7);
    expect(panelOf(8, SIDES)).toBe(0);
    expect(panelOf(16.4, SIDES)).toBe(0);
  });

  it('a seek to where it already rests is no motion at all', () => {
    const still = rest(4);
    expect(seek(still, 4, SIDES)).toBe(still);
    expect(seek(still, 12, SIDES)).toBe(still);
  });

  it('with motion off it is simply there', () => {
    expect(settled(nudge(rest(2), 1))).toEqual(rest(3));
    expect(settled(release(hold(rest(2.4)), 20))).toEqual(rest(2));
    expect(settled(release(hold(rest(2.6)), 0))).toEqual(rest(3));
    expect(settled(seek(rest(0), 5, SIDES))).toEqual(rest(-3));
  });

  it('takes the hand back at any moment', () => {
    const moving = advance(nudge(rest(0), 1), 0.1);
    const held = hold(moving);
    expect(held.mode).toBe('held');
    expect(held.at).toBe(moving.at);
    expect(advance(held, 1)).toBe(held);
  });
});

describe('the drum under the hand', () => {
  const a = apothem(SIDES);
  const R = circumradius(SIDES);
  const edge = 1.27; // the drum's outline is never narrower than this: its ribs at 67.5 degrees

  it('is an eight-sided prism: the panels meet at the ribs', () => {
    expect(a).toBeCloseTo(1.2071, 4);
    expect(R).toBeCloseTo(1.3066, 4);
    expect(R * Math.sin(Math.PI / SIDES)).toBeCloseTo(0.5, 12);
  });

  it('takes hold of the paper that is drawn under the finger', () => {
    // The middle of the facing panel, and the rib at its right edge.
    expect(grab(0, 0, SIDES, EYE).r).toBeCloseTo(a, 12);
    expect(grab(0, 0, SIDES, EYE).angle).toBeCloseTo(0, 12);
    const rib = grab(seen(R, Math.PI / SIDES, EYE) - 1e-9, 0, SIDES, EYE);
    expect(rib.r).toBeCloseTo(R, 6);
    expect(rib.angle).toBeCloseTo(Math.PI / SIDES, 6);
    // Any finger on the drum: the point it holds is seen exactly where the finger is.
    for (const at of [0, 0.3, -1.7, 5.5]) {
      for (let x = -edge * 0.98; x <= edge * 0.98; x += edge / 13) {
        const grip = grab(x, at, SIDES, EYE);
        const world = grip.angle - (at * 2 * Math.PI) / SIDES;
        expect(seen(grip.r, world, EYE)).toBeCloseTo(x, 9);
        expect(grip.r).toBeGreaterThanOrEqual(a - 1e-9);
        expect(grip.r).toBeLessThanOrEqual(R + 1e-9);
      }
    }
  });

  it('keeps that paper under the finger wherever the finger goes', () => {
    for (const at of [0, 0.3, -1.7]) {
      for (const from of [-1.1, -0.4, 0, 0.2, 0.9]) {
        const grip = grab(from, at, SIDES, EYE);
        // Not moving the finger does not move the drum.
        expect(follow(grip, from, SIDES, EYE, at)).toBeCloseTo(at, 9);
        for (const to of [-1.15, -0.6, 0.05, 0.5, 1.1]) {
          const turned = follow(grip, to, SIDES, EYE, at);
          const world = grip.angle - (turned * 2 * Math.PI) / SIDES;
          expect(seen(grip.r, world, EYE)).toBeCloseTo(to, 9);
          // A finger going right carries the paper right: the panels count down.
          if (to > from + 1e-6) expect(turned).toBeLessThan(at);
          if (to < from - 1e-6) expect(turned).toBeGreaterThan(at);
        }
      }
    }
  });

  it('a finger past the drum leaves the paper at its edge, and never a NaN', () => {
    const grip = grab(0.3, 0, SIDES, EYE);
    for (const x of [-50, -3, 3, 50, 1e9]) {
      const turned = follow(grip, x, SIDES, EYE, 0);
      expect(Number.isFinite(turned)).toBe(true);
      expect(Math.abs(turned)).toBeLessThan(SIDES / 2);
    }
    for (const x of [-40, -1.6, 1.6, 40]) {
      const beside = grab(x, 0.2, SIDES, EYE);
      expect(beside.r).toBeCloseTo(R, 12);
      expect(Number.isFinite(beside.angle)).toBe(true);
    }
  });

  it('stays on the same turn of the winding', () => {
    const grip = grab(0.1, 16.25, SIDES, EYE);
    expect(follow(grip, 0.1, SIDES, EYE, 16.25)).toBeCloseTo(16.25, 9);
    expect(follow(grip, 0.1, SIDES, EYE, -7.75)).toBeCloseTo(-7.75, 9);
  });
});
