import type { Resume } from './schema';

/**
 * The record as terraced fields: the drawing at the head of the Résumé, made from content/resume.json alone, so it
 * can never disagree with the page under it.
 *
 * Time runs along the hill's foot, west to east (the scroll's own direction). Each role is one terrace cut into the
 * slope: as long as its dates, one step higher than the role before it, with a furrow for each of its highlights.
 * The study is the stream at the foot. An award is a full mark on the terrace of its year. The terrace of today runs
 * on into the mist, a jade mark where it stands now.
 *
 * Drawn in the house hand of the Projects page's pictures (ink on paper, a little azurite, jade for what is live; a
 * fine line, a brush stroke, a full mark, an open mark, a soft wash), seeded, so every build draws the same hill.
 * No words in the drawing: its labels are the page's own text, laid over it (Terraces.tsx).
 */

/** The drawing's width on a laptop, and on a phone (a narrower sheet, so its terraces stand taller), and its height. */
export const WIDE = 1000;
export const NARROW = 560;
export const H = 236;
const PAD = 14;
const GROUND = 166; // the hill's foot
const STEP = 27; // one terrace up
const STREAM = GROUND + 11;
export const AXIS = GROUND + 30; // the years' line
const RISE = 9; // a terrace wall's run

export const INK = '#0c151c';
const INK2 = '#2b3941';
const INK3 = '#4b5b64';
const INK4 = '#8a9aa3';
const INDIGO = '#244a63';
const AZURE = '#2e79b0';
const JADE = '#1c7d82';

/** A mark of the drawing. `kind` is how it comes in: a line drawn along its length, a wash fading in, a mark
 *  pressed, a stroke laid from its start. `at` and `t`: when it starts and how long it takes, ms. */
export interface Mark {
  d: string;
  kind: 'draw' | 'fade' | 'press' | 'lay';
  at: number;
  t: number;
  fill?: string;
  stroke?: string;
  width?: number;
  opacity?: number;
}

export interface Label {
  text: string;
  /** where it stands, as a share of the drawing (0 to 100) */
  x: number;
  y: number;
  at: number;
  kind: 'role' | 'study' | 'year';
  /** set back west of its point (its end stands there) */
  back?: boolean;
}

export interface Drawing {
  marks: Mark[];
  labels: Label[];
  /** the top of the hill's wash and its foot, for the gradient */
  top: number;
  ground: number;
  /** where the mist begins to take the hill, as a share of the width */
  mist: number;
  width: number;
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type P = [number, number];

/** A smooth path through points (Catmull-Rom as cubic Béziers). */
function through(pts: P[], closed = false): string {
  const n = pts.length;
  const at = (i: number): P => (closed ? pts[((i % n) + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  let d = `M${f(pts[0]![0])} ${f(pts[0]![1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

class Hand {
  marks: Mark[] = [];
  private r: () => number;
  constructor(seed: number) {
    this.r = rng(seed);
  }
  jit(a: number) {
    return (this.r() * 2 - 1) * a;
  }
  /** a fine line through points, ruled by hand: straight runs wobble a little */
  hair(
    pts: P[],
    o: { w?: number; c?: string; op?: number; amp?: number; at?: number; t?: number; ruled?: boolean } = {},
  ) {
    const { w = 1, c = INK3, op = 0.9, amp = 0.45, at = 0, t = 700, ruled = false } = o;
    const out: P[] = [pts[0]!];
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1]!;
      const [x2, y2] = pts[i]!;
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const k = Math.max(1, Math.round(L / 30));
      const nx = -(y2 - y1) / L;
      const ny = (x2 - x1) / L;
      for (let j = 1; j <= k; j++) {
        const u = j / k;
        const a = j < k ? this.jit(amp) : 0;
        out.push([x1 + (x2 - x1) * u + nx * a, y1 + (y2 - y1) * u + ny * a]);
      }
    }
    // (a line with corners, the hill's own, is joined straight: a smooth curve would overshoot each wall)
    const d = ruled ? out.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('') : through(out);
    this.marks.push({ d, kind: 'draw', at, t, stroke: c, width: w, opacity: op });
  }
  /** a brush stroke from one point to another, `w` at its widest: lands blunt, swells, lifts thin */
  brush(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    w: number,
    o: { c?: string; op?: number; at?: number; t?: number } = {},
  ) {
    const { c = INK2, op = 0.92, at = 0, t = 520 } = o;
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / L;
    const uy = (y2 - y1) / L;
    const nx = -uy;
    const ny = ux;
    const N = Math.max(7, Math.round(L / 13));
    const left: P[] = [];
    const right: P[] = [];
    let drift = 0;
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      drift = drift * 0.6 + this.jit(0.5) * 0.4;
      const prof = (0.44 + 0.56 * Math.sin(Math.PI * Math.pow(u, 0.7))) * (1 - 0.3 * u);
      const h = (w / 2) * prof * (1 + this.jit(0.05));
      const cx = x1 + ux * L * u + nx * drift;
      const cy = y1 + uy * L * u + ny * drift;
      left.push([cx + nx * h, cy + ny * h]);
      right.push([cx - nx * h, cy - ny * h]);
    }
    const tip: P = [x2 + ux * w * 0.22, y2 + uy * w * 0.22];
    const heel: P = [x1 - ux * w * 0.3, y1 - uy * w * 0.3];
    this.marks.push({
      d: through([...left, tip, ...right.reverse(), heel], true),
      kind: 'lay',
      at,
      t,
      fill: c,
      opacity: op,
    });
  }
  private blob(x: number, y: number, r: number, j = 0.06, k = 9) {
    const pts: P[] = [];
    const ph = this.r() * Math.PI * 2;
    for (let i = 0; i < k; i++) {
      const a = ph + (i / k) * Math.PI * 2;
      const rr = r * (1 + this.jit(j));
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    return through(pts, true);
  }
  /** a full mark */
  dot(x: number, y: number, r: number, o: { c?: string; at?: number } = {}) {
    this.marks.push({
      d: this.blob(x, y, r),
      kind: 'press',
      at: o.at ?? 0,
      t: 420,
      fill: o.c ?? INDIGO,
      opacity: 0.94,
    });
  }
  /** a soft wash over a closed shape: its outline smooth, or (`ruled`) straight from corner to corner */
  wash(pts: P[], c: string, op: number, at = 0, t = 700, ruled = false) {
    const d = ruled ? `${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('')}Z` : through(pts, true);
    this.marks.push({ d, kind: 'fade', at, t, fill: c, opacity: op });
  }
  /** a wash under a smooth ridge, down to a level foot */
  ridge(pts: P[], foot: number, c: string, op: number, at = 0, t = 900) {
    const first = pts[0]!;
    const last = pts[pts.length - 1]!;
    const d = `${through(pts)}L${f(last[0])} ${f(foot)}L${f(first[0])} ${f(foot)}Z`;
    this.marks.push({ d, kind: 'fade', at, t, fill: c, opacity: op });
  }
}

/** The lines of a terrace's face, from under its shelf (`top`) to the foot, on one grid for the whole hill so the
 *  fields of neighbouring terraces line up: the first `furrows` in ink, the rest in azurite, fading with depth. */
const LINE = 6.6;
function fieldLines(hand: Hand, a: number, b: number, top: number, furrows: number, at: number) {
  const rows: number[] = [];
  for (let fy = GROUND - 5; fy > top + 5; fy -= LINE) rows.unshift(fy);
  rows.forEach((fy, k) => {
    const inset = 2.5 + (k % 2) * 1.8 + Math.abs(hand.jit(1.2));
    if (b - a - 2 * inset < 5) return;
    const ink = k < furrows;
    const deep = k / Math.max(1, rows.length - 1);
    hand.hair(
      [
        [a + inset, fy],
        [(a + b) / 2, fy + 0.5 + Math.abs(hand.jit(0.9))],
        [b - inset, fy],
      ],
      {
        w: ink ? 0.7 : 0.55,
        c: ink ? INK3 : AZURE,
        op: ink ? 0.6 : 0.36 - 0.3 * deep,
        amp: 0.3,
        at: at + k * 30,
        t: 340,
      },
    );
  });
}

/** "2021-08" → 2021.583 (the month's start); an end runs to the month's close. A year alone ("2020") stands at
 *  its middle: the record does not say which month. */
function when(iso: string, end = false): number {
  const [y, m] = iso.split('-').map(Number) as [number, number | undefined];
  if (!m) return y + 0.5;
  return y + (m - (end ? 0 : 1)) / 12;
}

/** A role or a degree as the drawing names it: its first clause ("Lead AI/ML Architect | Tech Lead, AI Center of
 *  Excellence" → "Lead AI/ML Architect"; "Data Architect and Engineering Lead, …" → "Data Architect"; "Bachelor of
 *  Science in Computer Science, …" → "Bachelor of Science"). */
export const short = (s: string) => s.split(/\s*(?:,|&|\||\band\b|\bin\b)\s*/)[0] ?? s;

export function drawTerraces(r: Resume, width: number = WIDE, today: Date = new Date()): Drawing {
  const W = width;
  const hand = new Hand(20171);
  const now = today.getUTCFullYear() + today.getUTCMonth() / 12 + today.getUTCDate() / 365;
  const roles = [...r.work].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const study = r.education[0];
  const t0 = Math.min(when(study?.startDate ?? roles[0]!.startDate), when(roles[0]!.startDate)) - 0.3;
  const t1 = now + 0.42;
  const x = (t: number) => PAD + ((t - t0) / (t1 - t0)) * (W - 2 * PAD);
  const y = (level: number) => GROUND - level * STEP;
  const top = y(roles.length);
  const labels: Label[] = [];

  // the far hill behind, a pale azurite ridge rising east to its peak over today's terrace
  const ridge: P[] = [
    [x(t0 + (t1 - t0) * 0.5), GROUND],
    [x(t0 + (t1 - t0) * 0.6), GROUND - STEP * 1.7],
    [x(t0 + (t1 - t0) * 0.7), top + 12],
    [x(t0 + (t1 - t0) * 0.79), top - 14],
    [x(t0 + (t1 - t0) * 0.87), top - 30],
    [x(t0 + (t1 - t0) * 0.935), top - 21],
    [W - PAD, top - 6],
  ];
  hand.ridge(ridge, GROUND, AZURE, 0.075, 0, 900);

  // the foot of the hill, and the stream of the study years along it
  hand.hair(
    [
      [x(t0), GROUND],
      [x(now + 0.3), GROUND],
    ],
    { w: 0.8, c: INK4, op: 0.75, at: 0, t: 900 },
  );
  if (study) {
    const s0 = x(when(study.startDate));
    const s1 = x(when(study.endDate, true));
    hand.brush(s0, STREAM, s1, STREAM, 6.5, { c: AZURE, op: 0.26, at: 120, t: 700 });
    hand.hair(
      [
        [s0 + 12, STREAM + 5],
        [s1 - 16, STREAM + 5],
      ],
      { w: 0.6, c: AZURE, op: 0.45, amp: 0.8, at: 380, t: 600 },
    );
    labels.push({ text: short(study.degree), x: (s0 / W) * 100, y: ((GROUND - 7) / H) * 100, at: 300, kind: 'study' });
  }

  // the hill's own line: the walls and shelves, a terrace a role, rising east
  const line: P[] = [[x(t0), GROUND]];
  let level = 0;
  roles.forEach((w, i) => {
    const a = x(when(w.startDate));
    line.push([a - RISE, y(level)], [a - RISE * 0.35, y(i + 1) + STEP * 0.3], [a, y(i + 1)]);
    level = i + 1;
    line.push([x(w.endDate ? when(w.endDate, true) : now), y(level)]);
  });
  line.push([W - PAD, y(level)]);
  // the wash under it: the slope's whole body, more azurite the higher it climbs
  hand.wash([...line, [W - PAD, GROUND], [x(t0), GROUND]], AZURE, 1, 200, 900, true);
  const body = hand.marks.length - 1;
  hand.hair(line, { w: 0.85, c: INK4, op: 0.85, amp: 0.3, at: 150, t: 1500, ruled: true });

  roles.forEach((w, i) => {
    const lvl = i + 1;
    const a = x(when(w.startDate));
    const b = x(w.endDate ? when(w.endDate, true) : now);
    const yy = y(lvl);
    const at = 420 + i * 230;
    // the field's lit top, a band of azurite under its edge
    hand.wash(
      [
        [a + 1, yy + 1],
        [b - 1, yy + 1],
        [b - 3, yy + 9],
        [a + 3, yy + 10],
      ],
      AZURE,
      0.16,
      at,
      500,
      true,
    );
    // the wall, then the shelf's edge in the brush
    hand.hair(
      [
        [a - RISE, y(lvl - 1)],
        [a - RISE * 0.35, yy + STEP * 0.3],
        [a, yy],
      ],
      { w: 1.1, c: INK3, op: 0.9, at: at - 60, t: 260 },
    );
    hand.brush(a, yy, b, yy, b - a > 60 ? 3.4 : 2.6, { c: INK2, op: 0.9, at, t: 420 });
    // the field's face, terraced down to the foot as the painting draws its fields: a furrow in ink for each of
    // the role's highlights, then the paddies' lines in azurite, paler as they go down
    fieldLines(hand, a, b, yy, w.highlights.length, at + 160);
    // (a terrace too short for its name carries it back west, the name ending where the field ends)
    const back = b - a < ((W - 2 * PAD) / (t1 - t0)) * 0.9;
    labels.push({
      text: short(w.position),
      x: ((back ? b : a) / W) * 100,
      y: ((yy - 7) / H) * 100,
      at: at + 120,
      kind: 'role',
      back,
    });
  });

  // the bare slope between two roles, and today's terrace running on into the mist: fields without furrows
  roles.forEach((w, i) => {
    const from = x(w.endDate ? when(w.endDate, true) : now);
    const next = roles[i + 1];
    const to = next ? x(when(next.startDate)) - RISE : W - PAD;
    if (to - from > 8) fieldLines(hand, from + 2, to, y(i + 1), 0, 420 + i * 230 + 300);
  });

  // the marks: each award, a full mark on the terrace of its year (his résumé names the award and its year in the
  // role's first line; it gives no years for the certifications, so they are not drawn)
  const onTerrace = (year: number) => {
    const t = year + 0.5;
    let i = roles.findIndex((w) => when(w.startDate) <= t && t < (w.endDate ? when(w.endDate, true) : now + 1));
    if (i < 0) i = roles.findLastIndex((w) => when(w.startDate) <= t);
    const w = roles[Math.max(0, i)]!;
    const a = x(when(w.startDate)) + 10;
    const b = x(w.endDate ? when(w.endDate, true) : now) - 10;
    return { cx: Math.min(b, Math.max(a, x(t))), cy: y(Math.max(0, i) + 1) - 6.5, i: Math.max(0, i) };
  };
  for (const a of r.awards) {
    const { cx, cy, i } = onTerrace(Number(a.date.slice(0, 4)));
    hand.dot(cx, cy, 4.1, { at: 420 + i * 230 + 380 });
  }

  // today: the jade mark where the last terrace stands now
  hand.dot(x(now), y(roles.length) - 5.5, 3, { c: JADE, at: 420 + roles.length * 230 + 200 });

  // the years along the foot
  for (let yr = Math.ceil(t0); yr <= today.getUTCFullYear(); yr++) {
    hand.hair(
      [
        [x(yr), AXIS - 12],
        [x(yr), AXIS - 8],
      ],
      { w: 0.7, c: INK4, op: 0.8, amp: 0, at: 0, t: 200 },
    );
    labels.push({ text: String(yr), x: (x(yr) / W) * 100, y: (AXIS / H) * 100, at: 0, kind: 'year' });
  }

  // the body's wash is a gradient (Terraces.tsx), not a flat colour
  hand.marks[body]!.fill = `url(#terraces-wash-${W})`;
  return { marks: hand.marks, labels, top, ground: GROUND, mist: ((x(now) + 12) / W) * 100, width: W };
}
