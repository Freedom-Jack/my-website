import { describe, expect, it } from 'vitest';
import {
  FASTEST,
  LONGEST_FRAME,
  MOST_GIVE,
  NOTCH,
  STEP,
  advance,
  coast,
  energy,
  give,
  heading,
  hold,
  nearest,
  positionFor,
  pullTo,
  release,
  rest,
  settled,
  speedFor,
  throwLimit,
  type Scroll,
} from '@/features/navigation/scroll-law';

const LAST = 5; // six places: Home 0 to Contact 5

/** The scroll in the hand at `at` (the hand may have it past an end: the paper gives). */
const inHand = (at: number) => pullTo(hold(rest(0, LAST)), at);

/** Run the scroll at a screen's rate until it rests. Returns it, how long that took and how far out it went. */
function run(start: Scroll, hz: number, limit = 30) {
  let scroll = start;
  let frames = 0;
  let low = scroll.at;
  let high = scroll.at;
  while (scroll.mode !== 'rest' && frames < limit * hz) {
    scroll = advance(scroll, 1 / hz);
    frames++;
    low = Math.min(low, scroll.at);
    high = Math.max(high, scroll.at);
  }
  return { scroll, seconds: frames / hz, low, high };
}

// A fixed spread of positions and speeds, no randomness: every case is the same on every run.
const positions = [0, 0.001, 0.25, 0.4999, 0.5, 0.5001, 0.75, 1, 2.49, 3.2, 4.5, 4.9, 5, -0.4, -3, 5.6, 40];
const speeds = [0, 0.01, -0.01, 0.6, -1.3, 2.4, -3.9, 4, -4, 24, -400, 1e6];

describe('the scroll at rest', () => {
  it('comes to rest exactly on one of the six places from any position and any speed', () => {
    for (const at of positions) {
      for (const speed of speeds) {
        const { scroll, seconds } = run(release(inHand(at), speed), 60);
        const from = `from ${at} at ${speed}`;
        expect(scroll.mode, from).toBe('rest');
        expect(Number.isInteger(scroll.at), `${from}: ${scroll.at}`).toBe(true);
        expect(scroll.at, from).toBeGreaterThanOrEqual(0);
        expect(scroll.at, from).toBeLessThanOrEqual(LAST);
        expect(scroll.speed).toBe(0);
        expect(seconds, from).toBeLessThan(3);
      }
    }
  });

  it('does not move, and asks for nothing, once it rests', () => {
    const still = rest(3, LAST);
    expect(advance(still, 1 / 60)).toBe(still);
    expect(advance(still, 10)).toBe(still);
    expect(release(hold(still), 0)).toEqual(still);
    expect(energy(still)).toBe(0);
  });

  it('is always on the scroll when it rests, whatever it is told', () => {
    expect(rest(-3, LAST).at).toBe(0);
    expect(rest(9, LAST).at).toBe(LAST);
    expect(rest(Number.NaN, LAST).at).toBe(0);
    expect(nearest(2.5, LAST)).toBe(2);
    expect(nearest(-0.4, LAST)).toBe(0);
    expect(nearest(7, LAST)).toBe(LAST);
  });

  it('settles at once for a reader who has asked for no motion', () => {
    expect(settled(inHand(1.8)).at).toBe(2);
    expect(settled(release(inHand(1.2), 4)).at).toBe(release(inHand(1.2), 4).goal);
    expect(settled(inHand(-0.3)).at).toBe(0);
  });
});

describe('the scroll let go', () => {
  it('loses energy and never gains it', () => {
    for (const at of [0, 0.3, 0.5, 2.2, 4.8, -0.05, 5.08]) {
      for (const speed of [0, 1, -2, 3, -4, 4]) {
        let scroll = release(inHand(at), speed);
        let before = energy(scroll);
        const first = before;
        let steps = 0;
        while (scroll.mode !== 'rest' && steps < 240 * 30) {
          scroll = advance(scroll, STEP);
          steps++;
          const now = energy(scroll);
          // One step of the integrator may wobble by a hair; it may never climb.
          expect(now, `step ${steps} from ${at} at ${speed}`).toBeLessThanOrEqual(before * 1.004 + 1e-6);
          expect(now).toBeLessThanOrEqual(first * 1.004 + 1e-6);
          before = now;
        }
        expect(energy(scroll)).toBe(0);
      }
    }
  });

  it('never runs faster than its throw or its notch can account for', () => {
    for (const at of [0.2, 1.5, 3.9]) {
      for (const speed of [0.5, -1.5, 3, -4]) {
        let scroll = release(inHand(at), speed);
        const thrown = Math.abs(scroll.speed);
        // (a notch speeds up a scroll let go beside it: never past what the notch itself holds)
        const notch = Math.sqrt(scroll.pull) * Math.abs(scroll.goal - scroll.at);
        let top = thrown;
        while (scroll.mode !== 'rest') {
          scroll = advance(scroll, 1 / 120);
          top = Math.max(top, Math.abs(scroll.speed));
        }
        expect(top).toBeLessThanOrEqual(Math.max(thrown, notch) + 1e-9);
        expect(scroll.pull).toBeLessThanOrEqual(NOTCH);
      }
    }
  });

  it('comes back from a pull that did not pass half-way', () => {
    for (const from of [0, 1, 2, 3, 4, 5]) {
      for (const by of [0.05, 0.2, 0.45, -0.05, -0.3, -0.45]) {
        const { scroll } = run(release(inHand(from + by), 0), 60);
        expect(scroll.at, `from ${from} by ${by}`).toBe(from);
      }
    }
  });

  it('goes on to the next place from a pull past half-way', () => {
    expect(run(release(inHand(0.55), 0), 60).scroll.at).toBe(1);
    expect(run(release(inHand(2.45), 0), 60).scroll.at).toBe(2);
    expect(run(release(inHand(3.4), 0), 60).scroll.at).toBe(3);
  });

  it('a flick lands one place on, never further', () => {
    // (a finger's width of paper, let go at any speed)
    for (const from of [0, 1, 2, 3, 4]) {
      for (const speed of [1.4, 2.5, 6, 80]) {
        const east = run(release(inHand(from + 0.08), speed, 0.08), 60).scroll.at;
        expect(east, `east from ${from} at ${speed}`).toBe(from + 1);
        const west = run(release(inHand(from + 1 - 0.08), -speed, 0.08), 60).scroll.at;
        expect(west, `west from ${from + 1} at ${speed}`).toBe(from);
      }
    }
  });

  it('a long pull thrown hard may pass a place', () => {
    const { scroll } = run(release(inHand(0.7), FASTEST, 0.7), 60);
    expect(scroll.at).toBeGreaterThanOrEqual(2);
    expect(throwLimit(0.7)).toBeGreaterThan(throwLimit(0.08));
    expect(throwLimit(Infinity)).toBe(FASTEST);
  });

  it('carries on the way it was thrown and seats without rolling back out', () => {
    for (const at of [0, 0.2, 1.45, 2.7]) {
      for (let speed = 0.25; speed <= FASTEST; speed += 0.25) {
        const start = release(inHand(at), speed);
        const { scroll, high } = run(start, 120);
        expect(scroll.at).toBe(start.goal);
        // (a weak throw from beside a place is drawn back to it: that is the notch, not a roll back)
        if (start.goal <= at) continue;
        // (it may pass its notch by a hair as it seats: never by a visible length)
        expect(high, `from ${at} at ${speed}`).toBeLessThanOrEqual(start.goal + 0.03);
      }
    }
  });

  it('rests on the same place at 30, 60, 120 and 240 Hz', () => {
    for (const at of positions) {
      for (const speed of speeds) {
        const start = release(inHand(at), speed);
        const places = [30, 60, 120, 240].map((hz) => run(start, hz).scroll.at);
        expect(new Set(places).size, `from ${at} at ${speed}: ${places.join(' ')}`).toBe(1);
        expect(places[0]).toBe(start.goal);
      }
    }
  });

  it('arrives within a second of a flick to the next place', () => {
    const { scroll, seconds } = run(release(inHand(0.12), 1.2, 0.12), 60);
    expect(scroll.at).toBe(1);
    expect(seconds).toBeLessThan(1);
  });

  it('takes the same path whatever the frames, to within two steps', () => {
    const start = release(inHand(0.3), 3.2);
    const after = (hz: number, seconds: number) => {
      let scroll = start;
      for (let i = 0; i < Math.round(seconds * hz); i++) scroll = advance(scroll, 1 / hz);
      return scroll.at;
    };
    for (const seconds of [0.1, 0.3, 0.5]) {
      const at60 = after(60, seconds);
      for (const hz of [30, 120, 240]) expect(Math.abs(after(hz, seconds) - at60)).toBeLessThan(2 * 5 * STEP);
    }
  });

  it('a long frame is cut short, so a tab coming back never jumps', () => {
    const start = release(inHand(0.3), 3);
    const once = advance(start, 5);
    const capped = advance(start, LONGEST_FRAME);
    expect(once.at).toBe(capped.at);
  });
});

describe('the ends of the scroll', () => {
  it('give a little under the hand and no more', () => {
    expect(give(2.3, LAST)).toBe(2.3);
    expect(give(0, LAST)).toBe(0);
    expect(give(LAST, LAST)).toBe(LAST);
    let before = 0;
    for (let over = 0.01; over < 30; over *= 1.5) {
      const west = give(-over, LAST);
      const east = give(LAST + over, LAST);
      expect(west).toBeLessThan(0);
      expect(west).toBeGreaterThan(-MOST_GIVE);
      expect(east - LAST).toBeCloseTo(-west, 12);
      expect(-west).toBeGreaterThan(before); // (further for a longer pull)
      expect(-west).toBeLessThan(over); // (never as far as the hand)
      before = -west;
    }
    expect(inHand(-50).at).toBeGreaterThan(-MOST_GIVE);
    expect(inHand(900).at).toBeLessThan(LAST + MOST_GIVE);
  });

  it('send a throw back: it never leaves the scroll for good', () => {
    for (const speed of [-0.5, -3, -4, -1e6]) {
      const { scroll, low } = run(release(inHand(0.1), speed), 60);
      expect(scroll.at).toBe(0);
      expect(low).toBeGreaterThan(-0.35);
    }
    for (const speed of [0.5, 3, 4, 1e6]) {
      const { scroll, high } = run(release(inHand(4.9), speed), 60);
      expect(scroll.at).toBe(LAST);
      expect(high).toBeLessThan(LAST + 0.35);
    }
    expect(run(release(inHand(-40), 0), 60).scroll.at).toBe(0);
  });
});

describe('numbers that are not numbers', () => {
  it('never reach the position or the speed', () => {
    const bad = [Number.NaN, Infinity, -Infinity];
    for (const value of bad) {
      const pulled = pullTo(hold(rest(2, LAST)), value);
      expect(Number.isFinite(pulled.at)).toBe(true);
      const thrown = release(inHand(1.3), value, value);
      expect(Number.isFinite(thrown.speed)).toBe(true);
      expect(Number.isFinite(thrown.goal)).toBe(true);
      const stepped = advance(release(inHand(1.3), 2), value);
      expect(Number.isFinite(stepped.at)).toBe(true);
      expect(Number.isFinite(stepped.speed)).toBe(true);
      const { scroll } = run(thrown, 60);
      expect(Number.isInteger(scroll.at)).toBe(true);
    }
    expect(Number.isFinite(coast(1e308))).toBe(true);
    expect(give(Number.NaN, LAST)).toBe(0);
  });
});

describe('the throw', () => {
  it('runs as far as its speed earns, and the speed for a length is its inverse', () => {
    expect(coast(0)).toBe(0);
    expect(coast(-2)).toBe(-coast(2));
    for (const far of [0.1, 0.5, 1, 2]) expect(coast(speedFor(far))).toBeCloseTo(far, 6);
    expect(coast(FASTEST)).toBeGreaterThan(2);
    expect(coast(FASTEST)).toBeLessThan(4);
  });

  it('knows where it is heading', () => {
    expect(heading(inHand(1.7))).toBe(2);
    expect(heading(release(inHand(1.7), -3))).toBe(release(inHand(1.7), -3).goal);
    expect(heading(rest(4, LAST))).toBe(4);
  });
});

describe('the hand on the painting', () => {
  // A camera like the painting's: one place a place, each place's own offset blended in between.
  const offsets = [0.02, -0.11, -0.2, -0.16, -0.27, -0.19];
  const leftAt = (at: number) => {
    const k = Math.min(LAST - 1, Math.max(0, Math.floor(at)));
    const f = Math.min(1, Math.max(0, at - k));
    const e = f * f * (3 - 2 * f);
    return at + offsets[k]! + (offsets[k + 1]! - offsets[k]!) * e;
  };

  it('keeps the painted point under the finger', () => {
    const scale = 1437; // CSS px a place
    for (const from of [0, 1, 2.3, 4]) {
      for (const dx of [-600, -150, -3, 40, 380]) {
        const at = positionFor(leftAt, leftAt(from) - dx / scale, LAST);
        if (at < 0 || at > LAST) continue;
        // the point that was under the finger has moved by exactly dx
        expect((leftAt(from) - leftAt(at)) * scale).toBeCloseTo(dx, 2);
      }
    }
  });

  it('counts a pull past an end as a length, one place a place', () => {
    expect(positionFor(leftAt, leftAt(0) - 0.3, LAST)).toBeCloseTo(-0.3, 9);
    expect(positionFor(leftAt, leftAt(LAST) + 0.2, LAST)).toBeCloseTo(LAST + 0.2, 9);
    expect(positionFor(leftAt, Number.NaN, LAST)).toBe(0);
  });
});
