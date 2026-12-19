import { describe, expect, it } from 'vitest';
import { advance, hold, pullTo, release, rest } from '@/features/navigation/scroll-law';
import { FOOT, HEAD, berth, down, east, reach, water, west } from '@/features/projects/river';
import { findBreaches } from '@/lib/compliance';

/**
 * Work's river (features/projects/river.ts): where each project is moored, for any number of them, and the water
 * they lie on. The stroke that travels it is moved by the handscroll's own law, with a mooring for a place.
 */
describe('the moorings along the river', () => {
  it('lie in order from the head to the foot, evenly, for one to eight projects', () => {
    for (let count = 1; count <= 8; count++) {
      const at = Array.from({ length: count }, (_, i) => down(i, count));
      for (const y of at) {
        expect(y).toBeGreaterThanOrEqual(HEAD - 1e-9);
        expect(y).toBeLessThanOrEqual(FOOT + 1e-9);
      }
      for (let i = 1; i < count; i++) expect(at[i]! - at[i - 1]!).toBeCloseTo(reach(count), 9);
      if (count > 1) {
        expect(at[0]).toBeCloseTo(HEAD, 9);
        expect(at[count - 1]).toBeCloseTo(FOOT, 9);
      }
    }
    // (a lone project is moored half-way down)
    expect(down(0, 1)).toBeCloseTo(0.5, 9);
  });

  it('runs on past either end, so a stroke pulled past the last mooring has somewhere to be', () => {
    expect(down(-0.1, 4)).toBeLessThan(down(0, 4));
    expect(down(3.1, 4)).toBeGreaterThan(down(3, 4));
    expect(down(0.1, 1)).toBeGreaterThan(down(0, 1));
    expect(down(Number.NaN, 4)).toBe(HEAD);
  });

  it('keeps every name on the water, inside the box', () => {
    for (let i = 0; i <= 100; i++) {
      const y = i / 100;
      expect(west(y)).toBeGreaterThan(0);
      expect(east(y)).toBeLessThan(1);
      expect(berth(y)).toBeGreaterThan(west(y));
      // (a name has at least half the box's breadth of water to lie on)
      expect(east(y) - berth(y)).toBeGreaterThan(0.5);
    }
  });

  it('bends once: the west bank goes out and comes back, with no kink', () => {
    const edge = Array.from({ length: 41 }, (_, i) => west(0.1 + (0.8 * i) / 40));
    const furthest = edge.indexOf(Math.min(...edge));
    expect(furthest).toBeGreaterThan(8);
    expect(furthest).toBeLessThan(32);
    expect(edge[0]! - edge[furthest]!).toBeGreaterThan(0.05);
    expect(edge[40]! - edge[furthest]!).toBeGreaterThan(0.03);
    for (let i = 1; i < edge.length; i++) expect(Math.abs(edge[i]! - edge[i - 1]!)).toBeLessThan(0.02);
  });

  it('is the same water every time it is laid', () => {
    const once = water();
    expect(water()).toEqual(once);
    for (const d of [once.wash, once.deep, once.shore, ...once.lights, once.ripples]) {
      expect(d.startsWith('M')).toBe(true);
      expect(d).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it('writes its points so that no run of numbers reads as a phone number', () => {
    const { wash, deep, shore, lights, ripples } = water();
    const drawn = [wash, deep, shore, ...lights, ripples];
    expect(findBreaches(drawn.join('" d="'))).toEqual([]);
    for (const d of drawn) expect(d).not.toMatch(/\d \d+ \d/);
  });
});

describe('the stroke on the river, by the handscroll’s law', () => {
  const settle = (s: ReturnType<typeof rest>) => {
    let now = s;
    for (let i = 0; i < 2400 && now.mode === 'free'; i++) now = advance(now, 1 / 60);
    return now;
  };

  it('comes to rest exactly at a mooring after any throw', () => {
    for (const count of [1, 2, 4, 8]) {
      const last = count - 1;
      for (const from of [0, last])
        for (const thrown of [-6, -1.2, -0.2, 0, 0.2, 1.2, 6]) {
          const held = pullTo(hold(rest(from, last)), from + 0.3 * Math.sign(thrown));
          const end = settle(release(held, thrown, 0.3));
          expect(end.mode).toBe('rest');
          expect(Number.isInteger(end.at)).toBe(true);
          expect(end.at).toBeGreaterThanOrEqual(0);
          expect(end.at).toBeLessThanOrEqual(last);
        }
    }
  });

  it('goes one mooring on for a short flick, and back for a pull let go before half-way', () => {
    const flick = pullTo(hold(rest(0, 3)), 0.15);
    expect(settle(release(flick, 3, 0.15)).at).toBe(1);
    const short = pullTo(hold(rest(1, 3)), 1.4);
    expect(settle(release(short, 0, 0.4)).at).toBe(1);
    const far = pullTo(hold(rest(1, 3)), 1.6);
    expect(settle(release(far, 0, 0.6)).at).toBe(2);
  });

  it('gives a little past the last mooring and comes back', () => {
    const past = pullTo(hold(rest(3, 3)), 4.5);
    expect(past.at).toBeGreaterThan(3);
    expect(past.at).toBeLessThan(3.13);
    expect(settle(release(past, 2, 1.5)).at).toBe(3);
  });
});
