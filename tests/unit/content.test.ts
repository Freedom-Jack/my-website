import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import raw from '@content/resume.json';
import { home } from '@content/pages/home';
import { work } from '@content/pages/work';
import { site } from '@content/site';
import overrides from '@content/github/overrides.json';
import { resumeSchema } from '@/features/resume/schema';
import { publicResume } from '@/features/resume/resume';
import { caseFrontmatter } from '@/features/work/cases';
import { noteFrontmatter } from '@/features/writing/notes';
import { findBreaches } from '@/lib/compliance';
import { imageSize } from '@/lib/image-size';
import { mdxFiles } from './frontmatter';

/** Every file under a folder, recursively. */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('content/resume.json (the single source of the résumé, its PDF, resume.json and the JSON-LD)', () => {
  it('matches its schema', () => {
    expect(() => resumeSchema.parse(raw)).not.toThrow();
  });
  it('refuses a phone number field outright', () => {
    const withPhone = structuredClone(raw) as { basics: Record<string, unknown> };
    withPhone.basics.phone = '555 0100';
    expect(resumeSchema.safeParse(withPhone).success).toBe(false);
  });
  it('refuses any location: no street address, not even the city (his word, 2026-12-01)', () => {
    for (const location of [{ address: '1 Main Street' }, { city: 'Toronto' }]) {
      const withLocation = structuredClone(raw) as { basics: Record<string, unknown> };
      withLocation.basics.location = location;
      expect(resumeSchema.safeParse(withLocation).success).toBe(false);
    }
    const roleWithCity = structuredClone(raw) as { work: Record<string, unknown>[] };
    roleWithCity.work[0]!.location = 'Toronto, ON';
    expect(resumeSchema.safeParse(roleWithCity).success).toBe(false);
  });
  it('lists the roles newest first', () => {
    const starts = raw.work.map((w) => w.startDate);
    expect([...starts].sort().reverse()).toEqual(starts);
  });
  it('publishes a clean JSON Resume: no page-only fields, no markup, the site address', () => {
    const doc = publicResume([]);
    const text = JSON.stringify(doc);
    expect(text).not.toMatch(/\]\(https?:/); // no [link](url) markup
    expect(text).not.toMatch(/\{\{/); // tokens filled
    expect(doc.basics.url).toBe(`${site.url}/`);
    expect(doc.education[0]).not.toHaveProperty('honors');
    expect(doc.awards.every((a) => !('note' in a))).toBe(true);
  });
});

describe('content/writing/*.mdx', () => {
  const notes = mdxFiles('content/writing');
  it('has at least one piece the live site carries (not a draft)', () =>
    expect(notes.filter((n) => (n.data as { draft?: boolean }).draft !== true).length).toBeGreaterThan(0));
  for (const n of notes) {
    it(`${n.file}: front matter, and its figure there and large enough for its card`, () => {
      const r = noteFrontmatter.safeParse(n.data);
      expect(r.success, r.success ? '' : r.error.message).toBe(true);
      if (r.success && r.data.figure) {
        const file = path.join('public/writing', n.slug, r.data.figure.file);
        const size = imageSize(readFileSync(file));
        expect(size, `${file}: a PNG, JPEG or WebP`).not.toBeNull();
        // the card sets it 860 px wide at most: a smaller file would be blurred there
        expect(size!.width, `${file} is ${size!.width} px wide`).toBeGreaterThanOrEqual(860);
      }
    });
  }
  it('a note that places its tally has one, and its slides ask only for what it has', () => {
    for (const n of notes) {
      const r = noteFrontmatter.safeParse(n.data);
      if (!r.success) continue;
      if (/<Tally\s*\/>/.test(n.body)) expect(r.data.tally, `${n.file}: <Tally /> without a tally`).toBeDefined();
      for (const s of r.data.slides ?? []) {
        if (s.tally) expect(r.data.tally, `${n.file}: a slide asks for its tally`).toBeDefined();
        if (s.figure) expect(r.data.figure, `${n.file}: a slide asks for its figure`).toBeDefined();
      }
      const total = r.data.tally?.marks.reduce((t, m) => t + m.n, 0) ?? 0;
      if (r.data.tally) expect(total, `${n.file}: a tally with no marks`).toBeGreaterThan(0);
    }
  });
  it('every figure in public/writing/ belongs to a note (none left behind)', () => {
    const dir = path.join(process.cwd(), 'public/writing');
    const slugs = new Set(notes.map((n) => n.slug));
    let left: string[] = [];
    try {
      left = readdirSync(dir).filter((d) => !slugs.has(d));
    } catch {
      // no figures yet
    }
    expect(left).toEqual([]);
  });
});

describe('content/work/*.mdx', () => {
  const cases = mdxFiles('content/work');
  for (const c of cases) {
    it(`${c.file}: front matter, its drawing, its sections`, () => {
      const r = caseFrontmatter.safeParse(c.data);
      expect(r.success, r.success ? '' : r.error.message).toBe(true);
      if (r.success && r.data.diagram) {
        for (const kind of ['wide', 'tall']) {
          const svg = path.join('content/work/diagrams', `${r.data.diagram.name}.${kind}.svg`);
          expect(() => readFileSync(svg)).not.toThrow();
        }
      }
      const labels = [...c.body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
      expect(labels.length).toBeGreaterThan(0);
      for (const l of labels)
        // the case's spine: a missing part is left out, never renamed
        expect(['Problem', 'My part', 'The hard part', 'Outcome and status', 'Evidence', 'Stack']).toContain(l);
    });
  }
  it('orders are unique (the index table, newest first)', () => {
    const orders = cases.map((c) => (c.data as { order: number }).order);
    expect(new Set(orders).size).toBe(orders.length);
  });
  it('says how many there are where the words count them ("Six projects", "All six projects")', () => {
    const words = [
      'zero',
      'one',
      'two',
      'three',
      'four',
      'five',
      'six',
      'seven',
      'eight',
      'nine',
      'ten',
      'eleven',
      'twelve',
    ];
    const n = words[cases.length]!;
    expect(work.index.title.toLowerCase()).toContain(`${n} projects`);
    expect(work.meta.description.toLowerCase()).toContain(`${n} projects`);
  });
});

describe('the hard rules, across every content file (AGENTS.md)', () => {
  const files = walk(path.join(process.cwd(), 'content')).filter((f) => /\.(ts|json|mdx|svg)$/.test(f));
  for (const f of files) {
    it(`${path.relative(process.cwd(), f)}: no phone, street address, PMP, CJK or old PDF`, () => {
      expect(findBreaches(readFileSync(f, 'utf8'))).toEqual([]);
    });
  }
  it('meta descriptions fit in 160 characters', () => {
    expect(home.meta.description.length).toBeLessThanOrEqual(160);
    expect(work.meta.description.length).toBeLessThanOrEqual(160);
  });
  it('the public email is the one Jack chose', () => expect(site.email).toBe('qxjack@gmail.com'));
  it('the footer\'s "Updated" month (typed by hand) is no older than any content date', () => {
    // (a draft is not on the live site, so its date does not count)
    const notes = mdxFiles('content/writing')
      .map((n) => n.data as { published: string; modified?: string; draft?: boolean })
      .filter((n) => n.draft !== true);
    const dates = [
      home.meta.modified,
      home.now.month,
      home.games.month,
      raw.meta.lastModified,
      overrides.updated,
      ...notes.map((n) => n.modified ?? n.published),
    ];
    for (const d of dates)
      expect(String(d).slice(0, 7) <= site.updated, `${d} is newer than "${site.updated}"`).toBe(true);
  });
});

describe('figures say where they come from, and Now stays dated', () => {
  const cases = mdxFiles('content/work');
  for (const c of cases) {
    const fm = c.data as { figure: { basis: string; note: string; value: string }; outcome: string };
    it(`${path.relative(process.cwd(), c.file)}: a figure with a basis; a link out only from a public source`, () => {
      expect(['public-source', 'internal', 'projected']).toContain(fm.figure.basis);
      if (fm.figure.basis !== 'public-source') expect(fm.figure.note).not.toMatch(/\]\(|https?:/);
      // a projection is said as one, in words
      if (fm.figure.basis === 'projected') {
        expect(`${fm.figure.value} ${fm.figure.note}`.toLowerCase()).toContain('projected');
        expect(fm.outcome.toLowerCase()).toContain('projected');
      }
    });
  }
  it('Home’s "Now" and its games are never more than 90 days old (their months are printed)', () => {
    const dated = [...(home.now.lines.length ? [['now', home.now.month]] : []), ['games', home.games.month]];
    for (const [name, month] of dated) {
      const start = Date.parse(`${month}-01T00:00:00Z`);
      expect(Number.isFinite(start)).toBe(true);
      const days = (Date.now() - start) / 86_400_000;
      expect(days, `content/pages/home.ts ${name}.month ${month} is ${Math.round(days)} days old`).toBeLessThanOrEqual(
        90,
      );
    }
  });
});
