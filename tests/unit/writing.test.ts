import { byMonth, entries, feedEntries } from '@/features/writing/journal';
import { journal, type JournalEntry } from '@content/journal';
import { describe, expect, it } from 'vitest';
import { hashCut } from '@/features/writing/seal-cut';
import { dayRange } from '@/lib/dates';
import { draftOnlyPictures } from '@/lib/draft-pictures';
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

describe('a continuous Journal', () => {
  const post = (id: string, date: string, draft = false): JournalEntry => ({
    id,
    date,
    draft,
    paragraphs: [`First line of ${id}.`, 'Another paragraph.'],
  });
  const sample = [
    post('older', '2025-01-01'),
    post('a', '2026-04-08'),
    post('b', '2026-04-08'),
    post('c', '2026-12-12', true),
  ];

  it('validates the complete preview but excludes every unapproved entry from the public stream', () => {
    expect(entries(journal, true)).toHaveLength(journal.length);
    expect(entries(journal)).toHaveLength(journal.filter((p) => !p.draft).length);
    expect(entries(sample).map((p) => p.id)).toEqual(['a', 'b', 'older']);
    expect(entries(sample, true).map((p) => p.id)).toEqual(['c', 'a', 'b', 'older']);
    expect(sample[0]!.id).toBe('older');
    expect(byMonth(entries([]))).toEqual([]);
  });
  it('skips empty months and groups same-day entries in authored order', () => {
    const months = byMonth(entries(sample));
    expect(months.map(([month, posts]) => [month, posts.length])).toEqual([
      ['2026-04', 2],
      ['2025-01', 1],
    ]);
    expect(months[0]![1].map((p) => p.id)).toEqual(['a', 'b']);
  });
  it('reads the same with a single entry, and after a year without one', () => {
    const one = [post('only', '2026-12-12')];
    expect(byMonth(entries(one)).map(([month, posts]) => [month, posts.length])).toEqual([['2026-12', 1]]);
    expect(feedEntries(one).map((n) => n.href)).toEqual(['/writing/#entry-only']);
    const later = [post('next', '2027-12-20'), ...one];
    expect(byMonth(entries(later)).map(([month]) => month)).toEqual(['2027-12', '2026-12']);
  });
  it('withholds a picture only while every entry that uses it is a draft', () => {
    const picture = {
      src: '/images/journal/sunday.webp',
      alt: 'A still lake',
      width: 800,
      height: 500,
      caption: 'Sunday',
    };
    const draft = { ...post('c', '2026-12-12', true), picture };
    expect(draftOnlyPictures([draft, draft, post('a', '2026-04-08')])).toEqual([picture.src]);
    expect(draftOnlyPictures([draft, { ...post('d', '2026-12-13'), picture }])).toEqual([]);
    expect(draftOnlyPictures([post('a', '2026-04-08')])).toEqual([]);
    expect(draftOnlyPictures()).toEqual(draftOnlyPictures(journal));
  });
  it('gives each public item a unique permanent RSS URL and keeps complete paragraphs', () => {
    const feed = feedEntries(sample);
    expect(feed.map((n) => n.href)).toEqual(['/writing/#entry-a', '/writing/#entry-b', '/writing/#entry-older']);
    expect(feed[0]!.description).toBe('First line of a.\n\nAnother paragraph.');
    expect(feedEntries([sample[3]!])).toEqual([]);
  });
  it('permits only a captioned local image and validates it even on an unpublished entry', () => {
    const picture = {
      src: '/images/journal/sunday.webp',
      alt: 'A still lake',
      width: 800,
      height: 500,
      caption: 'Sunday morning',
    };
    const withImage = { ...sample[3]!, picture };
    expect(entries([withImage], true)[0]?.picture).toEqual(picture);
    const drawing = { ...picture, src: '/images/desk/half-second.svg' };
    expect(entries([{ ...withImage, picture: drawing }], true)[0]?.picture).toEqual(drawing);
    for (const mistake of [
      { src: 'https://images.example/media.png' },
      { src: '//images.example/media.jpg' },
      { src: '/images/../media.png' },
      { src: '/images/%2e%2e/note.png' },
      { src: '/games/script.svg' },
      { src: '/images/desk/other.svg' },
      { src: '/images/desk/half-second.svg?test' },
      { src: '/images/journal/cloud.png?tag=other' },
      { width: 0 },
      { height: 5.5 },
      { alt: '  ' },
      { caption: '' },
    ]) {
      expect(() => entries([{ ...withImage, picture: { ...picture, ...mistake } }])).toThrow();
    }
  });

  it('keeps feed titles short and the entire entry available for reading', () => {
    const longLine = 'one two three four '.repeat(14).trim();
    const [post] = feedEntries([{ ...sample[0]!, paragraphs: [longLine, 'Again.'] }]);
    expect(post!.title.length).toBeLessThanOrEqual(90);
    expect(post!.title).toMatch(/…$/);
    expect(post!.description).toBe(longLine + '\n\nAgain.');
  });

  it('rejects duplicate fragments, invalid calendar days and empty entries, including drafts', () => {
    expect(() => entries([...sample, sample[1]!])).toThrow(/Duplicate/);
    expect(() => entries([post('bad-id', '2026-02-30')])).toThrow();
    expect(() => entries([post('../escape', '2026-12-12')])).toThrow();
    expect(() => entries([{ ...sample[3]!, paragraphs: ['  '] }])).toThrow();
  });
});
