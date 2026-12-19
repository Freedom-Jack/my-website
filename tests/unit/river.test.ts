import { describe, expect, it } from 'vitest';
import { advance, hold, pullTo, release, rest } from '@/features/navigation/scroll-law';
import { step, view } from '@/features/projects/river';

/**
 * Work's river is the painting's own (features/projects/river.ts): each project has its view along the town's
 * waterfront, for any number of them. The stroke that travels the names is moved by the handscroll's own law,
 * with a name for a place, and the painting rides with it.
 */
describe('the projects’ views of the town', () => {
  it('begin on the place’s own view, so the page opens on the painting as it stands', () => {
    for (let count = 0; count <= 9; count++) expect(view(0, count)).toBe(0);
  });

  it('lie evenly, each further along the waterfront, and never past the reach', () => {
    for (let count = 2; count <= 9; count++) {
      const views = Array.from({ length: count }, (_, i) => view(i, count));
      for (let i = 1; i < count; i++) expect(views[i]! - views[i - 1]!).toBeCloseTo(step(count), 9);
      expect(views[count - 1]!).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('are a third of the reach apart for up to four, and share the reach out for more', () => {
    for (const count of [2, 3, 4]) expect(step(count)).toBeCloseTo(1 / 3, 9);
    expect(view(3, 4)).toBeCloseTo(1, 9);
    for (const count of [5, 6, 9]) {
      expect(step(count)).toBeLessThan(1 / 3);
      expect(view(count - 1, count)).toBeCloseTo(1, 9);
    }
  });

  it('follow the stroke between two names and a little past the last, and never look west of the place', () => {
    expect(view(0.5, 4)).toBeCloseTo((view(0, 4) + view(1, 4)) / 2, 9);
    expect(view(3.1, 4)).toBeGreaterThan(view(3, 4));
    expect(view(3.12, 4)).toBeLessThan(1.05);
    expect(view(-0.1, 4)).toBe(0);
  });

  it('stay at the place’s own view for a lone project, or a position that is no number', () => {
    expect(step(1)).toBe(0);
    expect(view(0.1, 1)).toBe(0);
    expect(view(Number.NaN, 4)).toBe(0);
  });
});

describe('the stroke along the names, by the handscroll’s law', () => {
  const settle = (s: ReturnType<typeof rest>) => {
    let now = s;
    for (let i = 0; i < 2400 && now.mode === 'free'; i++) now = advance(now, 1 / 60);
    return now;
  };

  it('comes to rest exactly at a name after any throw', () => {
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

  it('goes one name on for a short flick, and back for a pull let go before half-way', () => {
    const flick = pullTo(hold(rest(0, 3)), 0.15);
    expect(settle(release(flick, 3, 0.15)).at).toBe(1);
    const short = pullTo(hold(rest(1, 3)), 1.4);
    expect(settle(release(short, 0, 0.4)).at).toBe(1);
    const far = pullTo(hold(rest(1, 3)), 1.6);
    expect(settle(release(far, 0, 0.6)).at).toBe(2);
  });

  it('gives a little past the last name and comes back', () => {
    const past = pullTo(hold(rest(3, 3)), 4.5);
    expect(past.at).toBeGreaterThan(3);
    expect(past.at).toBeLessThan(3.13);
    expect(settle(release(past, 2, 1.5)).at).toBe(3);
  });
});
