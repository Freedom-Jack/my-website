// Draws a project's showcase figure in the house hand (hand.mjs) from that project's own numbers (docs/SHOWCASE.md).
//   node tools/showcase/figures.mjs --out <dir> [repo ...]     writes <dir>/<repo>/.showcase/figure.svg
// <dir> is a folder of showcases being prepared (one folder per repository), or a checkout's parent folder.
// The numbers each drawing takes are at the top of its function, with where in the project they come from: when
// the project moves on (a step done, a tip tested), change the number and draw it again.
// A new project with nothing to film gets its own function in this file, made of the same few marks.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Fig, INK2, INK3, INK4, AZURE, JADE, INDIGO, LEAF, W, H } from './hand.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--out');
if (at < 0 || !args[at + 1]) {
  console.error('usage: node tools/showcase/figures.mjs --out <dir> [repo ...]');
  process.exit(2);
}
const out = path.resolve(args[at + 1]);
const want = args.filter((_, i) => i !== at && i !== at + 1);

const rad = Math.PI / 180;

/** Northstar: the Northern Dipper and the North Star as an ink star chart. Eight stars, eight build steps:
 *  a step done is a star inked, the next one is ringed twice, the rest are open. (README, "Status": 3 of 8.) */
function northstar({ done = 3 } = {}) {
  const fig = new Fig(8);
  // the handle's tip first, the North Star last (J2000: right ascension, declination, in degrees)
  const sky = [
    [206.885, 49.313],
    [200.981, 54.925],
    [193.507, 55.96],
    [183.857, 57.033],
    [178.458, 53.695],
    [165.46, 56.382],
    [165.932, 61.751],
    [37.955, 89.264],
  ];
  const ra0 = 182 * rad,
    de0 = 70 * rad;
  let pts = sky.map(([ra, de]) => {
    const a = ra * rad - ra0,
      d = de * rad;
    const k = 2 / (1 + Math.sin(de0) * Math.sin(d) + Math.cos(de0) * Math.cos(d) * Math.cos(a));
    return [
      -k * Math.cos(d) * Math.sin(a),
      -k * (Math.cos(de0) * Math.sin(d) - Math.sin(de0) * Math.cos(d) * Math.cos(a)),
    ];
  });
  // turn the chart so the way from the handle's tip to the North Star runs left to right, rising a little
  const [ax, ay] = pts[0],
    [px, py] = pts[7];
  const turn = -7 * rad - Math.atan2(py - ay, px - ax);
  pts = pts.map(([x, y]) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]);
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const box = { x: 92, y: 70, w: W - 184, h: H - 136 };
  const s = Math.min(box.w / (Math.max(...xs) - Math.min(...xs)), box.h / (Math.max(...ys) - Math.min(...ys)));
  const ox = box.x + (box.w - s * (Math.max(...xs) - Math.min(...xs))) / 2 - s * Math.min(...xs);
  const oy = box.y + (box.h - s * (Math.max(...ys) - Math.min(...ys))) / 2 - s * Math.min(...ys);
  pts = pts.map(([x, y]) => [ox + x * s, oy + y * s]);

  const R = (i) => (i === 7 ? 14.5 : i < done ? 12 : i === done ? 14 : 10);
  const seg = (i, j, pad = 7) => {
    const [x1, y1] = pts[i],
      [x2, y2] = pts[j];
    const L = Math.hypot(x2 - x1, y2 - y1),
      a = (R(i) + pad) / L,
      b = (R(j) + pad) / L;
    return [
      [x1 + (x2 - x1) * a, y1 + (y2 - y1) * a],
      [x2 - (x2 - x1) * b, y2 - (y2 - y1) * b],
    ];
  };
  const step = 210; // ms between stars
  fig.wash(pts[7][0], pts[7][1], 122, AZURE, 0.28, { at: step * 7 + 300, t: 1200 });
  // the bowl's closing side, and the way on to the star: faint, they are the chart's own lines
  fig.hair(seg(6, 3), { w: 1.9, c: INK3, o: 0.5, dash: '2 9', at: step * 6 + 200, t: 600 });
  fig.hair(seg(6, 7, 16), { w: 1.9, c: INK3, o: 0.6, dash: '1.5 11', at: step * 6 + 500, t: 900 });
  for (let i = 0; i < 6; i++) {
    const walked = i + 1 < done,
      next = i + 1 === done;
    if (walked) fig.hair(seg(i, i + 1), { w: 2.8, at: step * i + 200, t: step + 120 });
    else if (next) fig.hair(seg(i, i + 1), { w: 2.4, c: INK2, o: 0.85, dash: '10 8', at: step * i + 250, t: 500 });
    else fig.hair(seg(i, i + 1), { w: 1.9, c: INK3, o: 0.6, dash: '2 9', at: step * i + 250, t: 500 });
  }
  pts.forEach(([x, y], i) => {
    const at = step * i;
    if (i === 7) {
      fig.ring(x, y, R(i), { w: 2.2, c: INDIGO, o: 0.95, fill: LEAF, at: at + 250, t: 600 });
      fig.dot(x, y, 3.4, { c: INDIGO, o: 0.9, at: at + 500, t: 400 });
    } else if (i < done) fig.dot(x, y, R(i), { at });
    else if (i === done) {
      fig.ring(x, y, R(i), { w: 2.4, at });
      fig.ring(x, y, 6, { w: 2, o: 0.8, at: at + 160 });
    } else fig.ring(x, y, R(i), { w: 2, c: INK3, o: 0.8, at });
  });
  return fig.svg();
}

/** briefbench: its leaderboard as a counting board. One mark per posted tip, in the leaderboard's order:
 *  full = a gain was seen, half = mixed, open = a comparison ran and showed none, faint = not measured yet.
 *  (bench/campaign.md, 1 Dec 2026: 59 entries; gain 3, mixed 5, no gain 4, unmeasured 47.) */
function briefbench({ tally = 'unuunuuuuuuuuuuuuuuuuuungumuunuuuuuuumuuuuuugmmmuuuuguuuuuu' } = {}) {
  const fig = new Fig(59);
  fig.zoom = 1.14;
  const cols = 15,
    rows = Math.ceil(tally.length / cols),
    px = 54,
    py = 72;
  const x0 = (W - (cols - 1) * px) / 2,
    y0 = (H - (rows - 1) * py) / 2;
  let k = 0;
  [...tally].forEach((m, i) => {
    const x = x0 + (i % cols) * px + fig.jit(1.4),
      y = y0 + Math.floor(i / cols) * py + fig.jit(1.4);
    if (m === 'u') return fig.speck(x, y, 3.8, { o: 0.85, at: 14 * i, t: 260 });
    const at = 950 + 150 * k++;
    if (m === 'g') return fig.dot(x, y, 12.5, { at });
    if (m === 'm') return fig.half(x, y, 12, { at });
    return fig.ring(x, y, 12, { w: 2.1, at });
  });
  return fig.svg();
}

/** Stock Insight: a watch kept on a line. Short ticks are the five-minute checks, tall ones the hourly: eleven
 *  short between two tall. Where something happens the line shakes, and a case opens with its sources kept.
 *  (README: "it checks USGS every five minutes and TWSE hourly"; "Reports keep their sources ... in the same case".) */
function stockInsight() {
  const fig = new Fig(24);
  fig.zoom = 1.1;
  fig.shift = [0, 10];
  const y = 338,
    x0 = 92,
    x1 = 868,
    gap = 13,
    q0 = 498,
    q1 = 652;
  // the line: quiet, then the tremor, then quiet again
  const line = [];
  for (let x = x0; x <= x1; x += 2.5) {
    let dy = 0;
    if (x > q0 && x < q1) {
      const u = (x - q0) / (q1 - q0);
      dy = -54 * Math.sin(Math.PI * Math.pow(u, 0.5)) * Math.pow(1 - u, 1.25) * 1.75 * Math.sin(u * Math.PI * 2 * 6.5);
    }
    line.push([x, y + dy + (x > q0 && x < q1 ? 0 : fig.jit(0.25))]);
  }
  const T = 2300,
    when = (x) => ((x - x0) / (x1 - x0)) * T;
  const peak = line.reduce((a, b) => (b[1] < a[1] ? b : a));
  fig.wash(peak[0] + 6, y - 8, 86, AZURE, 0.22, { at: when(peak[0]), t: 1000 });
  for (let i = 0, x = x0; x <= x1 + 0.1; i++, x += gap) {
    if (x > q0 - 4 && x < q1 + 4) continue;
    const tall = i % 12 === 0;
    fig.hair(
      [
        [x, y + 7],
        [x, y + (tall ? 30 : 14)],
      ],
      { w: tall ? 2 : 1.5, c: tall ? INK2 : INK4, o: tall ? 0.85 : 0.8, amp: 0, at: when(x), t: 220, cls: 'f' },
    );
  }
  fig.trace(line, { w: 2.3, at: 0, t: T });
  // the case: a leaf, its heading, three sources each with its mark
  const cx = 668,
    cy = 96,
    cw = 176,
    ch = 148,
    at = when(peak[0]) + 500;
  fig.hair(
    [
      [peak[0] + 4, peak[1] - 10],
      [peak[0] + 36, cy + ch - 34],
      [cx - 8, cy + ch - 26],
    ],
    { w: 1.6, c: INK3, o: 0.7, amp: 0, step: 400, at, t: 500 },
  );
  fig.sheet(cx, cy, cw, ch, { at: at + 350, t: 800 });
  fig.brush(cx + 20, cy + 28, cx + 96, cy + 28, 7.5, { at: at + 800, t: 420 });
  [0, 1, 2].forEach((i) => {
    const ly = cy + 62 + i * 27;
    fig.dot(cx + 24, ly, 4.2, { c: INDIGO, at: at + 1050 + i * 180, t: 320 });
    fig.hair(
      [
        [cx + 40, ly],
        [cx + 40 + [104, 86, 112][i], ly],
      ],
      { w: 1.7, c: INK3, o: 0.8, at: at + 1100 + i * 180, t: 420 },
    );
  });
  // still watching
  fig.wash(x1 + 2, y, 26, JADE, 0.3, { at: T, t: 600 });
  fig.dot(x1 + 2, y, 6.2, { c: JADE, at: T - 60, t: 420 });
  return fig.svg();
}

/** Logic Foundry: old records, the rules drawn out of them, and what the rules then decide.
 *  (README and examples/synthetic: 50 development records; eight rules; of 18 resolved assessment cases
 *  10 agree, 8 abstain, none disagree.) */
function logicFoundry({ records = 50, rules = 8, agree = 10, abstain = 8 } = {}) {
  const fig = new Fig(18);
  fig.zoom = 1.1;
  fig.shift = [-16, 0];
  // the records: a loose heap, no two on top of each other
  const cx = 214,
    cy = 270,
    rx = 118,
    ry = 150,
    heap = [];
  for (let tries = 0; heap.length < records && tries < 9000; tries++) {
    const a = fig.r() * Math.PI * 2,
      q = Math.sqrt(fig.r());
    const p = [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q];
    if (heap.every((h) => Math.hypot(h[0] - p[0], h[1] - p[1]) > 25)) heap.push(p);
  }
  heap.forEach(([x, y]) =>
    fig.dot(x, y, 3.6 + fig.r() * 1.6, { c: INK3, o: 0.5 + fig.r() * 0.35, at: fig.r() * 700, t: 360 }),
  );
  // the rules: eight strokes, each drawn out of the heap by a thread
  const sx = 432,
    top = cy - ((rules - 1) * 31) / 2;
  const edge = [...heap]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 14)
    .sort((a, b) => a[1] - b[1]);
  for (let i = 0; i < rules; i++) {
    const y = top + i * 31,
      len = 128 + fig.r() * 66;
    const from = edge[Math.round((i / (rules - 1)) * (edge.length - 1))];
    const mid = [(from[0] + sx) / 2 + 6, (from[1] + y) / 2];
    fig.hair(
      [
        [from[0] + 7, from[1]],
        [mid[0] - 22, from[1] + (y - from[1]) * 0.18],
        [mid[0] + 22, y - (y - from[1]) * 0.18],
        [sx - 12, y],
      ],
      { w: 1.3, c: INK4, o: 0.75, amp: 0, step: 400, at: 650 + i * 110, t: 620 },
    );
    fig.brush(sx, y, sx + len, y, 9, { at: 1150 + i * 120, t: 460 });
  }
  // the decisions: agree (full), abstain (open)
  const mx = 676,
    pitch = 23.4,
    my = cy - 20,
    at = 2350;
  fig.hair(
    [
      [sx + 206, cy],
      [mx - 26, cy],
    ],
    { w: 1.4, c: INK4, o: 0.8, dash: '2 7', at: 2150, t: 400 },
  );
  for (let i = 0; i < agree; i++) fig.dot(mx + i * pitch, my, 8.6, { at: at + i * 70, t: 340 });
  for (let i = 0; i < abstain; i++)
    fig.ring(mx + i * pitch, my + 40, 8.4, { w: 1.9, c: INK2, at: at + (agree + i) * 70, t: 340 });
  return fig.svg();
}

const FIGURES = {
  'northstar-agent-memory': northstar,
  briefbench,
  'ai-stock-insight': stockInsight,
  'logic-foundry': logicFoundry,
};
for (const [repo, draw] of Object.entries(FIGURES)) {
  if (want.length && !want.includes(repo)) continue;
  const dir = path.join(out, repo, '.showcase');
  mkdirSync(dir, { recursive: true });
  const svg = draw();
  writeFileSync(path.join(dir, 'figure.svg'), svg);
  console.log(`${repo}/.showcase/figure.svg  ${(svg.length / 1024).toFixed(1)} KB`);
}
