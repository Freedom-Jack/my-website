import { describe, expect, it } from 'vitest';
import overrides from '@content/github/overrides.json';
import snapshot from '@content/github/snapshot.json';
import { choose, denied, group, lineErrors, parseOverrides, repoSchema, type Repo } from '@/features/github/rules';
import { resumePage } from '@content/pages/resume';
import { site } from '@content/site';
import { CAREER_KIT_PDF, CJK, findBreaches, PHONE } from '@/lib/compliance';
import { redirects } from '@/lib/redirects';
import { NEXT_PLACE, normPath, PLACES, placeForPath, SCROLL_MAP } from '@/features/landscape/places';
import { careerYears, fillTokens, typeset } from '@/lib/typography';
import { plain } from '@/lib/markup';
import { longDate, monthYear, shortMonthYear } from '@/lib/dates';

const repo = (o: Partial<Repo>): Repo => ({
  name: 'x',
  description: 'A thing.',
  size: 100,
  pushed_at: '2026-01-01T00:00:00Z',
  created_at: '2019-01-01T00:00:00Z',
  ...o,
});

describe('In the open (features/github/rules)', () => {
  it('never lists job-application (now career-kit) or this site, whatever the API returns', () => {
    const out = choose(
      [
        repo({ name: 'job-application' }),
        repo({ name: 'career-kit' }),
        repo({ name: 'my-website' }),
        repo({ name: 'ok' }),
      ],
      new Map(),
      '2026-10-16',
    );
    expect(out.map((e) => e.name)).toEqual(['ok']);
    expect(denied('Job-Application')).toBe(true);
    expect(denied('Career-Kit')).toBe(true);
  });
  it('skips forks, archived, empty and placeholder repos', () => {
    const out = choose(
      [
        repo({ name: 'fork', fork: true }),
        repo({ name: 'arch', archived: true }),
        repo({ name: 'empty', size: 0 }),
        repo({ name: 'tiny', size: 7 }),
        repo({ name: 'tba', description: 'To be anounced' }),
        repo({ name: 'real' }),
      ],
      new Map(),
      '2026-10-16',
    );
    expect(out.map((e) => e.name)).toEqual(['real']);
  });
  it('groups recent (24 months) apart from early work', () => {
    const g = group(
      choose(
        [
          repo({ name: 'new', pushed_at: '2026-05-01T00:00:00Z' }),
          repo({ name: 'old', pushed_at: '2019-12-01T00:00:00Z' }),
        ],
        new Map(),
        '2026-10-16',
      ),
    );
    expect(g.recent.map((e) => e.name)).toEqual(['new']);
    expect(g.early.map((e) => e.name)).toEqual(['old']);
  });
  it('refuses a description with a phone number or CJK (unless an override line replaces it)', () => {
    expect(lineErrors('Call 416 555 0100.')).not.toEqual([]);
    expect(choose([repo({ name: 'p', description: 'Call 416 555 0100' })], new Map(), '2026-10-16')).toEqual([]);
  });
  it('the committed overrides and snapshot are valid, and render the four early repositories', () => {
    const o = parseOverrides(overrides);
    const g = group(choose(repoSchema.array().parse(snapshot.repos), o, snapshot.fetched));
    expect(g.early.map((e) => e.name)).toEqual(['world_qlearning', 'aStar-pathFinding', 'cryptology', 'reddit-tfidf']);
    expect(g.earlyRange).toEqual({ first: 2019, last: 2020 });
  });
});

describe('compliance patterns (lib/compliance)', () => {
  it('finds phone numbers in their common forms', () => {
    for (const p of [
      '(416) 555-0100',
      '416-555-0100',
      '416.555.0100',
      '+1 416 555 0100',
      '4165550100',
      'tel:+14165550100',
    ])
      expect(PHONE.test(p), p).toBe(true);
  });
  it('leaves years, ranges and figures alone', () => {
    for (const t of [
      '2017 – 2021',
      '50,000+ users',
      '99.9% uptime',
      '525% ROI',
      '2 TB',
      'mAP ≥ 70%',
      '18 hours',
      'Aug 2023 – Dec 2024',
    ])
      expect(findBreaches(t), t).toEqual([]);
  });
  it('finds CJK, PMP and the old PDF', () => {
    expect(CJK.test(String.fromCodePoint(0x5f90))).toBe(true);
    expect(findBreaches('PMP certified').map((f) => f.rule)).toContain('pmp');
    expect(findBreaches('/documents/QijinXu_Resume.pdf').map((f) => f.rule)).toContain('old-pdf');
    // (his career-kit PDF, at its one address, is the résumé's PDF on his word; that name anywhere else is not)
    expect(findBreaches(`<a href="${CAREER_KIT_PDF}">`)).toEqual([]);
    expect(findBreaches(CAREER_KIT_PDF.replace('/blob/', '/blob/old-')).map((f) => f.rule)).toContain('old-pdf');
    expect(resumePage.pdfHref).toBe(CAREER_KIT_PDF);
  });
  it('finds his city and its time zone (no location on the site: his word, 2026-12-01)', () => {
    for (const t of ['Based in Toronto, Canada.', 'Toronto, ON', 'Ontario', 'America/Toronto'])
      expect(
        findBreaches(t).map((f) => f.rule),
        t,
      ).toContain('city');
  });
});

describe('redirects', () => {
  it('sends the old résumé PDF to the résumé page, never to the new PDF', () => {
    const r = redirects.find((x) => /QijinXu_Resume\.pdf/.test(x.from));
    expect(r?.to).toBe('/resume/');
  });
  it('covers every old address', () => {
    const from = redirects.map((r) => r.from);
    for (const p of [
      '/projects',
      '/blog',
      '/blog/Building-Autonomous-AI-Agents',
      '/writing/building-modular-ai-agents',
      '/blog/welcome-to-my-first-blog',
      '/blog/welcome-to-my-second-blog',
    ])
      expect(from).toContain(p);
  });
});

describe('places (features/landscape/places)', () => {
  it('uses the labels and order of the painted places in the header', () => {
    expect(site.nav).toEqual(SCROLL_MAP.map(({ label, href }) => ({ label, href })));
  });
  it('puts each page at its place on the one painting', () => {
    expect(placeForPath('/').stretch).toBe(0);
    expect(placeForPath('/about/').stretch).toBe(1);
    expect(placeForPath('/work/').stretch).toBe(2);
    expect(placeForPath('/work/rag-assistant/').page).toBe('case');
    expect(placeForPath('/writing/what-is-an-ai-agent').page).toBe('article');
    expect(placeForPath('/writing/').stretch).toBe(3);
    expect(placeForPath('/resume/').stretch).toBe(4);
    expect(placeForPath('/contact/').stretch).toBe(5);
    expect(placeForPath('/nowhere/').stretch).toBe(6);
  });
  it('paints every page with the one composition, so a place looks the same from every page', () => {
    const all = Object.values(PLACES);
    expect(new Set(all.map((p) => `${p.distance}:${p.presence}`)).size).toBe(1);
    // SCROLL_MAP: the places in the painting's order, which is the nav's, one per stretch, the 404 off it
    expect(SCROLL_MAP.map((p) => p.stretch)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(SCROLL_MAP.map((p) => p.href)).toEqual(['/', '/about/', '/work/', '/writing/', '/resume/', '/contact/']);
  });
  it('is the stage on every page (the band: styles/band.css), the deep pages inside their place', () => {
    expect(Object.values(PLACES).every((p) => p.ground === 'living')).toBe(true);
    // (a case opens inside the town, a note inside the lake; nothing else is framed inside)
    expect(
      Object.values(PLACES)
        .filter((p) => p.inside)
        .map((p) => p.page),
    ).toEqual(['case', 'article']);
  });
  it('ends every page on the next place downstream; the crossing and the 404 end the scroll', () => {
    // (the way on, inscribed in the band: a case and a note point past their own place)
    expect(Object.fromEntries(Object.entries(NEXT_PLACE).map(([from, to]) => [from, to.page]))).toEqual({
      home: 'about',
      about: 'work',
      work: 'writing',
      case: 'writing',
      writing: 'resume',
      article: 'resume',
      resume: 'contact',
    });
    for (const [from, to] of Object.entries(NEXT_PLACE)) {
      // a place on the map, by its own name and address, one stretch on
      const place = SCROLL_MAP.find((p) => p.href === to.href);
      expect(place, to.href).toBeDefined();
      expect(place!.label).toBe(to.label);
      expect(placeForPath(to.href).page).toBe(to.page);
      expect(PLACES[to.page].stretch).toBe(PLACES[from as keyof typeof PLACES].stretch + 1);
    }
  });
  it('normalises paths like the site writes them', () => {
    expect(normPath('/work')).toBe('/work/');
    expect(normPath('/resume.pdf')).toBe('/resume.pdf');
    expect(normPath('/work/?x=1#y')).toBe('/work/');
  });
});

describe('typography and markup', () => {
  it('keeps units with their numbers', () => {
    expect(typeset('under 200 ms')).toBe('under 200 ms');
    expect(typeset('mAP ≥ 70%')).toBe('mAP ≥ 70%');
  });
  it('counts whole years of full-time work since Aug 2021', () => {
    expect(careerYears(new Date('2026-10-16T00:00:00Z'))).toBe(5);
    expect(careerYears(new Date('2026-07-31T00:00:00Z'))).toBe(4);
    expect(fillTokens('the last {{years}} years, {{years+}}', new Date('2026-10-16T00:00:00Z'))).toBe(
      'the last five years, 5+',
    );
  });
  it('strips markup to plain text', () => {
    expect(plain('About **90%**, [a link](/work/) and {kept together}')).toBe('About 90%, a link and kept together');
  });
  it('writes dates as the site does', () => {
    expect(monthYear('2026-10')).toBe('October 2026');
    expect(shortMonthYear('2023-08')).toBe('Aug 2023');
    expect(longDate('2025-04-20')).toBe('April 20, 2025');
  });
});
