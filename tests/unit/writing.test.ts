import { describe, expect, it } from 'vitest';
import { hashCut } from '@/features/writing/seal-cut';
import { dayRange } from '@/lib/dates';
import { middle, slidesHtml, type SlideNote } from '../../tools/slides';

/** Writing's colophons: the commit seals' carving, the days of the work, LinkedIn's slides cut from a note. */

describe("a commit's seal (features/writing/seal-cut)", () => {
  it('carves the first eight characters of the hash, two rows of four, inside the stone', () => {
    const d = hashCut('ca6fcf543c641067d8b7ccdf1007050017a72425');
    expect(d.match(/M/g)!.length).toBeGreaterThanOrEqual(8);
    const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(6);
    expect(Math.max(...nums)).toBeLessThanOrEqual(58);
  });
  it('tells every hex digit apart, and refuses what is not one', () => {
    const one = (ch: string) => hashCut(ch.repeat(8));
    const all = '0123456789abcdef'.split('').map(one);
    expect(new Set(all).size).toBe(16);
    expect(() => hashCut('zzzzzzzz')).toThrow(/hex digit/);
  });
});

describe('the days of the work (lib/dates dayRange)', () => {
  it('says a span the way the site writes dates', () => {
    expect(dayRange('2026-11-22', '2026-11-23')).toBe('November 22 to 23, 2026');
    expect(dayRange('2026-11-23', '2026-11-22')).toBe('November 22 to 23, 2026');
    expect(dayRange('2026-10-30', '2026-11-02')).toBe('October 30 to November 2, 2026');
    expect(dayRange('2026-12-30', '2027-01-02')).toBe('December 30, 2026 to January 2, 2027');
    expect(dayRange('2026-11-26', '2026-11-26')).toBe('November 26, 2026');
  });
});

describe("LinkedIn's slides (tools/slides.ts)", () => {
  const note: SlideNote = {
    slug: 'x',
    number: 4,
    title: 'A title',
    published: '2026-11-26',
    paragraphs: [
      'First thing. And what follows it, 22.5K of it.',
      'Second thing here.',
      'Third. More.',
      'Fourth.',
      'The last line.',
    ],
  };
  it('cuts the paragraphs but the last over at most three middle pages, each led by its first sentence', () => {
    const m = middle(note);
    expect(m).toHaveLength(3);
    expect(m[0]).toEqual({ lead: 'First thing.', text: 'And what follows it, 22.5K of it.' });
    expect(m.map((s) => s.lead).join(' ')).not.toContain('The last line.');
  });
  it("takes the note's own cut when it has one", () => {
    const own = [{ lead: 'Mine.', big: '87%' }];
    expect(middle({ ...note, slides: own })).toBe(own);
  });
  it('is one page per slide plus the title and the last; the last signed, its commits sealed and named', () => {
    const sealed = {
      ...note,
      from: { repo: 'briefbench', commits: [{ sha: 'ca6fcf543c641067d8b7ccdf1007050017a72425', date: '2026-11-22' }] },
    };
    const { html, count } = slidesHtml(sealed);
    expect(count).toBe(5);
    expect(html).toContain('width: 5400px');
    expect(html).toContain('The last line.');
    expect(html).toContain('sealed with ca6fcf5');
    expect(html).toContain('November 22, 2026');
    expect(html).not.toMatch(/[一-鿿]/);
  });
});

describe("a note's outline (features/writing/notes)", () => {
  it('names its sections as rehype-slug anchors them, and finds its closing line', async () => {
    const { outline } = await import('@/features/writing/notes');
    const o = outline(
      '---\ntitle: x\n---\n\nOpening.\n\n## What are agents?\n\nText.\n\n## When (and when not) to use agents\n\n<Tally />\n\n## What are agents?\n\nThe last line, **said plainly**.\n',
    );
    expect(o.sections).toEqual([
      { id: 'what-are-agents', text: 'What are agents?' },
      { id: 'when-and-when-not-to-use-agents', text: 'When (and when not) to use agents' },
      { id: 'what-are-agents-1', text: 'What are agents?' },
    ]);
    expect(o.closing).toBe('The last line, said plainly.');
  });
});

describe("the Journal's list, as data (features/writing/list)", () => {
  const e = (slug: string, o: Partial<import('@/features/writing/list').Entry>) => ({
    slug,
    title: slug,
    date: '2026-01-01',
    minutes: 1,
    order: 1,
    ...o,
  });
  const posts = [
    e('a', { date: '2025-04-20', order: 1, minutes: 2 }),
    e('b', { order: 2 }),
    e('c', { order: 3 }),
    e('d', { order: 4 }),
  ];

  it('orders newest first by default, the later of one day first', async () => {
    const { ORDER } = await import('@/features/writing/list');
    expect([...posts].sort(ORDER.newest).map((n) => n.slug)).toEqual(['d', 'c', 'b', 'a']);
    expect([...posts].sort(ORDER.oldest).map((n) => n.slug)).toEqual(['a', 'b', 'c', 'd']);
    expect([...posts].sort(ORDER.longest)[0]!.slug).toBe('a');
    expect([...posts].sort(ORDER.shortest).at(-1)!.slug).toBe('a');
  });

  it('keeps the order in the address and reads it back, newest first by default', async () => {
    const { sortOf, withSort, asksOf } = await import('@/features/writing/list');
    expect(withSort('?utm=x', 'oldest')).toBe('?utm=x&sort=oldest');
    expect(withSort('?sort=oldest', 'newest')).toBe('');
    expect([sortOf('?sort=oldest'), sortOf('?sort=sideways'), sortOf('')]).toEqual(['oldest', 'newest', 'newest']);
    expect([asksOf('?sort=oldest'), asksOf('?a=1&sort=longest'), asksOf('?sort=newest'), asksOf('?utm=x')]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});
