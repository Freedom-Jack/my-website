// sets/reach.ts — the reaches between the places: what a traveller along the scroll passes on the way from one page's
// place to the next. A handscroll is one country, not six pictures: between the mountain and the house there is a
// path with a rest pavilion on its ridge, on the river below the house boats go down to the town, where the river
// opens into the lake there are fishermen, a hamlet under the far hills and a sail far out, and the wide water of the
// crossing has its own boats and the landing on the far shore the ferry is bound for. Small things, far apart: the
// reaches stay quiet (the places are the scroll's dense passages, these its open ones), but never empty.
//
// Everything here is drawn with the town's own kit (sets/market.ts: its houses, trees, boats and people, at the town's
// scale and in its inks) and the water's-edge rushes (sets/young.ts), so the reaches are in the hand of the places they
// join. No set of its own: a figure layer belongs to a place (figures.ts: one set a stretch, two layers a view), so each
// reach is painted by the set whose layer covers it (retreat.ts, pavilion.ts, ferry.ts), which calls in here. A new
// motif between two places goes here; a new place's set calls what its reaches need.
//
// World px throughout (figures.ts): the caller hands in where things stand, in its own set's coordinates.

import { mix, mix3, type Env, type Pt, type Rng, type Streams } from '../figures';
import { Ink, noiseTable, nz, villageTree, softPatch, rib, folk, donkey, hall, dotTreeT, pollard, craft } from './market';
import { rushes } from './young';

/** How pale a thing stands with distance: `far` 0 (the town's own ink) .. 1 (the far shore, in mist). */
const alphaOf = (far: number) => 1 - 0.6 * Math.min(1, Math.max(0, far));

/**
 * A boat under one mat sail, out on open water: a low hull, a mast, and the sail's tall battened sheet, pale against
 * the far shore's mist. (x, y) the waterline at its stern; s its size (1: as long as the town's small boats); o.dir 1
 * (bow to the right) or -1; o.far how far off it is (paler, and it sits higher on the water: the caller places it).
 */
export function sail(env: Env, x: number, y: number, s: number, R: Rng, o: { dir?: 1 | -1; far?: number } = {}) {
  const { ctx, ink } = env;
  const { C, rgba } = ink;
  noiseTable();
  const dir = o.dir ?? 1, A = alphaOf(o.far ?? 0.5);
  const L = 30 * s;
  const P = (u: number, v: number): Pt => [x + dir * u, y - v];
  const B = new Ink(ctx);
  // on the water: the hull's dark smear and the sail's pale one, torn by the ripples
  for (let k = 0; k < 3; k++) {
    const yy = 1.2 + k * 1.3 * s;
    rib(B, rgba(C.ink2, (0.16 - k * 0.04) * A), [P(L * (0.08 + R() * 0.1), -yy), P(L * 0.5, -yy - 0.2), P(L * (0.84 + R() * 0.1), -yy)], { w: (1.3 - k * 0.2) * s, tin: 0.25, tout: 0.5, wob: 0.7, dry: 0.3, seed: k + x }, 0);
  }
  for (let k = 0; k < 4; k++) {
    const yy = 4 + k * 3.2 * s, w = (9 - k * 1.6) * s;
    B.line(rgba(C.white, (0.34 - k * 0.07) * A), 0.9 * s, [P(L * 0.42 - w * 0.5 + (R() - 0.5) * 2 * s, -yy), P(L * 0.42 + w * 0.5 + (R() - 0.5) * 2 * s, -yy)], 0);
  }
  // the hull: a low sliver, its stern a little raised, a mat cabin aft
  const hullC = mix3(mix3(C.timber, C.ink2, 0.45), C.indigoP, 0.28);
  const hull: Pt[] = [P(0, 3.6 * s), P(L * 0.3, 2.5 * s), P(L * 0.7, 2.4 * s), P(L, 3.3 * s), P(L * 0.93, 0.5 * s), P(L * 0.5, 0), P(L * 0.07, 0.4 * s)];
  B.fill(rgba(hullC, 0.9 * A), hull, 1);
  rib(B, rgba(C.ink, 0.75 * A), [hull[0], hull[1], hull[2], hull[3]], { w: 0.8 * s, tin: 0.05, tout: 0.1, wob: 0.25, seed: x + 3 }, 2);
  B.line(rgba(C.ink, 0.5 * A), 0.45 * s, [hull[3], hull[4], hull[5], hull[6], hull[0]], 2);
  const cab: Pt[] = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6; cab.push(P(L * mix(0.1, 0.36, t), 2.9 * s + Math.sin(Math.PI * t) * 3.2 * s)); }
  B.fill(rgba(mix3(C.tile, C.white, 0.5), 0.9 * A), cab, 2);
  B.line(rgba(C.ink, 0.55 * A), 0.4 * s, cab, 3);
  // the mast and the sail: a tall sheet of matting on its battens, its after edge bellied, lighter than the mist behind
  const mu = L * 0.56;
  const m0 = P(mu, 2.6 * s), m1 = P(mu + 0.5 * s, 31 * s);
  const a = P(mu + 1.6 * s, 5.2 * s), b = P(mu + 2.4 * s, 29 * s), c = P(mu - 9.5 * s, 26.6 * s), e = P(mu - 12.2 * s, 15.5 * s), d = P(mu - 11.2 * s, 6.4 * s);
  const sheet: Pt[] = [a, b, c, e, d];
  B.fill(rgba(mix3(C.white, C.indigoP, 0.14), 0.92 * A), sheet, 3);
  B.fill(rgba(mix3(C.ink2, C.white, 0.6), 0.22 * A), [c, e, d, [mix(d[0], a[0], 0.3), mix(d[1], a[1], 0.3)], [mix(e[0], a[0], 0.22), mix(e[1], b[1], 0.5)], [mix(c[0], b[0], 0.3), mix(c[1], b[1], 0.3)]], 4);
  for (let i = 1; i < 6; i++) {
    const t = i / 6, f: Pt = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    const back: Pt = t < 0.45 ? [mix(d[0], e[0], t / 0.45), mix(d[1], e[1], t / 0.45)] : [mix(e[0], c[0], (t - 0.45) / 0.55), mix(e[1], c[1], (t - 0.45) / 0.55)];
    B.line(rgba(C.ink, 0.34 * A), 0.32 * s, [f, [mix(f[0], back[0], 0.5), mix(f[1], back[1], 0.5) + 0.5 * s], back], 5);
  }
  rib(B, rgba(C.ink, 0.6 * A), [a, b, c, e, d, a], { w: 0.6 * s, tin: 0.03, tout: 0.05, wob: 0.3, dry: 0.12, seed: x + 7 }, 5);
  rib(B, rgba(C.ink, 0.85 * A), [m0, m1], { w: 0.9 * s, tin: 0.01, tout: 0.2, seed: x + 9 }, 6);
  B.line(rgba(C.ink, 0.35 * A), 0.26 * s, [m1, P(L * 0.98, 3.4 * s)], 6);
  B.line(rgba(C.ink, 0.35 * A), 0.26 * s, [d, P(L * 0.1, 4.6 * s)], 6);
  // the helmsman, aft
  folk(B, env, P(L * 0.1, 0)[0], y - 3.2 * s, 0.66 * s, R, { pose: 'sit', shadow: false, flip: dir > 0 });
  B.flush();
}

/**
 * A fisherman's punt on the open water: the town's small open boat, one man poling at its stern in a cone hat (and, with
 * o.mate, another sitting amidships over his line). (x, y) the waterline at its stern; o.dir 1 (bow to the right) or -1.
 * Returns the hull's box.
 */
export function punt(env: Env, x: number, y: number, R: Rng, own: Streams, key: string, o: { dir?: 1 | -1; s?: number; L?: number; mate?: boolean } = {}) {
  noiseTable();
  const dir = o.dir ?? -1, s = o.s ?? 0.75, L = o.L ?? 40;
  const r = craft(env, x, y, L, R, { s, cabin: false, dir });
  const Bc = new Ink(env.ctx);
  const p = r.P(L * 0.15, r.sheer(0.15), r.beam * 0.4);
  folk(Bc, env, p[0], p[1], s * 0.92, own(key, 'poler'), { load: 'punt', hat: 'cone', shadow: false, flip: dir < 0 });
  if (o.mate) {
    const q = r.P(L * 0.55, r.sheer(0.55), r.beam * 0.5);
    folk(Bc, env, q[0], q[1], s * 0.9, own(key, 'mate'), { pose: 'sit', shadow: false, flip: dir < 0 });
    // his line, out over the bow side to the water
    const tip: Pt = [q[0] + dir * 15 * s, q[1] - 7 * s];
    Bc.line(env.ink.rgba(env.ink.C.ink, 0.6), 0.35, [[q[0] + dir * 1.5 * s, q[1] - 5 * s], tip], 3);
    Bc.line(env.ink.rgba(env.ink.C.ink, 0.3), 0.25, [tip, [tip[0] + dir * 1.2 * s, y + 1]], 3);
  }
  Bc.flush();
  return r.box;
}

/**
 * A fishing hamlet on a far shore: three low houses among their trees (two thatched, a tiled one behind), nets drying
 * on a rack, a plank landing with a punt drawn up at it. `ground(x)` is the shore's line (world px) at x; the hamlet is
 * centred on `x`, about 120 world px long. o.far: how far off (the far shore of the lake: 0.5).
 */
export function hamlet(env: Env, x: number, ground: (x: number) => number, own: Streams, key: string, o: { far?: number; landing?: boolean } = {}) {
  const { ctx, ink } = env;
  const { C, rgba } = ink;
  noiseTable();
  const far = o.far ?? 0.5, A = alphaOf(far * 0.8);
  const g = (dx: number) => ground(x + dx);
  // its ground: paper, so the water and the hill's foot do not show through the houses, and a broken line of bank
  const G = new Ink(ctx);
  const top: Pt[] = [];
  for (let dx = -64; dx <= 64; dx += 6) top.push([x + dx, g(dx)]);
  G.fill(rgba(C.paper, 0.55), [...top.map(([px, py]): Pt => [px, py - 4 - 5 * Math.exp(-(((px - x) / 44) ** 2)) - 1.5 * nz(px * 0.05)]), ...top.slice().reverse().map(([px, py]): Pt => [px, py + 1])], 0);
  rib(G, rgba(C.ink, 0.3 * A), top.slice(2, 12).map(([px, py]): Pt => [px, py + 0.6]), { w: 0.9, tin: 0.3, tout: 0.4, wob: 0.8, dry: 0.35, seed: x + 3 }, 1);
  rib(G, rgba(C.ink, 0.26 * A), top.slice(13, 21).map(([px, py]): Pt => [px, py + 0.8]), { w: 0.8, tin: 0.3, tout: 0.4, wob: 0.8, dry: 0.4, seed: x + 5 }, 1);
  G.flush();
  // behind: trees over the roofs, the tiled house
  villageTree(env, x - 48, g(-48) - 6, 1.0, own(key, 'tree', 1), true);
  villageTree(env, x + 6, g(6) - 12, 1.15, own(key, 'tree', 2), true);
  hall(env, x + 12, g(24) - 8, 28, 9, own(key, 'hall', 'back'), { far: Math.min(1, far + 0.12), roof: 'hip', front: 'window', k: 0.72 });
  villageTree(env, x + 50, g(50) - 8, 0.95, own(key, 'tree', 3), true);
  // the two thatched houses on the shore
  hall(env, x - 36, g(-24) - 2, 25, 8.5, own(key, 'hall', 1), { far, thatch: true, roof: 'hip', front: 'door', d: 10, k: 0.85 });
  hall(env, x - 4, g(6) - 1.5, 21, 7.5, own(key, 'hall', 2), { far: Math.min(1, far + 0.04), thatch: true, roof: 'hip', front: 'blank', d: 9, k: 0.82 });
  dotTreeT(env, x - 58, g(-58) - 1, 0.6, own(key, 'dot', 1), { green: true, clusters: 5 });
  dotTreeT(env, x + 40, g(40) - 2, 0.7, own(key, 'dot', 2), { clusters: 5 });
  // the nets on their rack, and a man mending them
  const F = new Ink(ctx);
  const rx = x + 24, ry = g(24) - 0.5;
  for (const px of [rx, rx + 15]) F.line(rgba(C.ink, 0.6 * A), 0.5, [[px, ry], [px + 0.3, ry - 8.5]], 1);
  const line: Pt[] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; line.push([rx + 15 * t, ry - 8.2 + Math.sin(Math.PI * t) * 1.6]); }
  F.line(rgba(C.ink, 0.5 * A), 0.35, line, 1);
  for (let i = 1; i < 8; i++) F.line(rgba(C.ink2, 0.34 * A), 0.3, [line[i], [line[i][0] + (nz(i * 3.1 + x) - 0.5) * 1.2, line[i][1] + 3.4 + nz(i * 1.7 + x) * 2.2]], 1);
  folk(F, env, rx - 5, ry + 0.5, 0.9, own(key, 'mender'), { pose: 'bend', shadow: false, flip: false });
  // the landing: two planks on posts, run out into the water
  if (o.landing !== false) {
    const lx = x - 14, ly = g(-14) + 0.5;
    F.fill(rgba(mix3(C.timberM, C.ink2, 0.4), 0.65 * A), [[lx, ly], [lx + 16, ly], [lx + 19, ly + 4.2], [lx + 3, ly + 4.2]], 1);
    for (const px of [lx + 4, lx + 17]) F.line(rgba(C.ink, 0.5 * A), 0.55, [[px, ly + 4.2], [px + 0.2, ly + 8]], 1);
    F.line(rgba(C.ink, 0.45 * A), 0.6, [[lx, ly], [lx + 16, ly], [lx + 19, ly + 4.2]], 2);
  }
  F.flush();
}

/**
 * A landing on a far shore, where a ferry puts in: an open hall at the head of a short flight of stone steps, a tiled
 * hall and old trees behind it, a plank stage on posts in the water, and one person in white waiting on the steps.
 * `ground(x)` is the shore's line (world px) at x; the landing is centred on `x`, about 110 world px long.
 */
export function landing(env: Env, x: number, ground: (x: number) => number, own: Streams, key: string, o: { far?: number } = {}) {
  const { ctx, ink } = env;
  const { C, rgba } = ink;
  noiseTable();
  const far = o.far ?? 0.5, A = alphaOf(far * 0.8);
  const g = (dx: number) => ground(x + dx);
  const G = new Ink(ctx);
  const top: Pt[] = [];
  for (let dx = -58; dx <= 58; dx += 6) top.push([x + dx, g(dx)]);
  G.fill(rgba(C.paper, 0.55), [...top.map(([px, py]): Pt => [px, py - 4 - 6 * Math.exp(-(((px - x) / 40) ** 2)) - 1.5 * nz(px * 0.05)]), ...top.slice().reverse().map(([px, py]): Pt => [px, py + 1])], 0);
  rib(G, rgba(C.ink, 0.3 * A), top.slice(1, 9).map(([px, py]): Pt => [px, py + 0.6]), { w: 0.9, tin: 0.3, tout: 0.4, wob: 0.8, dry: 0.35, seed: x + 3 }, 1);
  rib(G, rgba(C.ink, 0.26 * A), top.slice(12, 19).map(([px, py]): Pt => [px, py + 0.8]), { w: 0.8, tin: 0.3, tout: 0.4, wob: 0.8, dry: 0.4, seed: x + 5 }, 1);
  G.flush();
  // behind: the old trees and the tiled hall
  villageTree(env, x - 44, g(-44) - 7, 1.1, own(key, 'tree', 1), true);
  villageTree(env, x + 2, g(2) - 13, 1.25, own(key, 'tree', 2), true);
  hall(env, x + 10, g(22) - 9, 30, 9.5, own(key, 'hall', 'back'), { far: Math.min(1, far + 0.12), roof: 'hip', front: 'window', k: 0.72 });
  villageTree(env, x + 48, g(48) - 8, 1.0, own(key, 'tree', 3), true);
  // the open hall at the head of the steps: its front open to the water, where one waits for the boat
  hall(env, x - 30, g(-18) - 3, 26, 9, own(key, 'hall', 'open'), { far, roof: 'hip', front: 'shop', wideShop: true, d: 10, k: 0.88 });
  dotTreeT(env, x - 52, g(-52) - 1, 0.62, own(key, 'dot', 1), { green: true, clusters: 5 });
  dotTreeT(env, x + 38, g(38) - 2, 0.7, own(key, 'dot', 2), { clusters: 5 });
  // the steps down to the water, the stage at their foot, and the one who waits
  const F = new Ink(ctx);
  const sx = x + 4, sy = g(4) - 1;
  F.fill(rgba(mix3(C.ink2, C.white, 0.55), 0.6 * A), [[sx - 6, sy - 2.4], [sx + 6, sy - 2.4], [sx + 7.5, sy + 3.6], [sx - 7.5, sy + 3.6]], 1);
  for (let i = 0; i < 4; i++) F.line(rgba(C.ink, 0.36 * A), 0.4, [[sx - 6.2 - i * 0.4, sy - 1.2 + i * 1.3], [sx + 6.2 + i * 0.4, sy - 1.2 + i * 1.3]], 2);
  const lx = sx + 9, ly = sy + 2.6;
  F.fill(rgba(mix3(C.timberM, C.ink2, 0.4), 0.65 * A), [[lx, ly], [lx + 17, ly], [lx + 20, ly + 4], [lx + 3, ly + 4]], 1);
  for (const px of [lx + 4, lx + 18]) F.line(rgba(C.ink, 0.5 * A), 0.55, [[px, ly + 4], [px + 0.2, ly + 7.6]], 1);
  F.line(rgba(C.ink, 0.45 * A), 0.6, [[lx, ly], [lx + 17, ly], [lx + 20, ly + 4]], 2);
  folk(F, env, sx - 0.5, sy - 1.6, 0.95, own(key, 'waiting'), { pose: 'stand', robe: C.white, shadow: false, flip: false, lean: 0 });
  F.flush();
}

/**
 * A sandbar in open water: a long low lens of sand that the water has left, its edge a broken line, rushes on it and
 * (o.tree) one small tree. (x, y) its middle at the waterline; w its length (world px).
 */
export function sandbar(env: Env, x: number, y: number, w: number, R: Rng, o: { tree?: 'dome' | 'pollard' | 'none'; reeds?: number; far?: number } = {}) {
  const { ctx, ink } = env;
  const { C, rgba } = ink;
  noiseTable();
  const A = alphaOf(o.far ?? 0.2);
  const h = Math.min(4.5, 1.6 + w * 0.02);
  const top: Pt[] = [], low: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, px = x - w / 2 + w * t, lens = Math.pow(Math.sin(Math.PI * t), 0.7);
    top.push([px, y - h * lens * (0.7 + 0.6 * nz(px * 0.07 + 3))]);
    low.push([px, y + 1.1 * lens + 0.5 * nz(px * 0.11 + 9)]);
  }
  softPatch(ctx, x, y + 2.5, w * 0.55, 5, rgba(C.paper, 0.6 * A));
  const B = new Ink(ctx);
  B.fill(rgba(mix3(C.paper, C.earth, 0.12), 0.9 * A), [...top, ...low.slice().reverse()], 0);
  rib(B, rgba(C.ink, 0.42 * A), top.slice(1, 14), { w: 0.9, tin: 0.2, tout: 0.4, wob: 0.8, dry: 0.3, seed: x + 1 }, 1);
  rib(B, rgba(C.ink, 0.34 * A), top.slice(15, 24), { w: 0.8, tin: 0.25, tout: 0.5, wob: 0.8, dry: 0.4, seed: x + 2 }, 1);
  rib(B, rgba(C.ink2, 0.3 * A), low.slice(3, 20).map(([px, py]): Pt => [px, py + 0.8]), { w: 1.1, tin: 0.3, tout: 0.5, wob: 0.8, dry: 0.5, seed: x + 4 }, 1);
  for (let i = 0; i < 5; i++) { const t = 0.15 + R() * 0.7, px = x - w / 2 + w * t; B.fill(rgba(C.ink2, 0.3 * A), [[px - 1.1, y - 0.2], [px, y - 1.3], [px + 1.3, y - 0.3], [px + 0.2, y + 0.4]], 2); }
  B.flush();
  // (a domed village tree: at this size a dot tree's long stem under a flat crown reads as a palm)
  const tree = o.tree ?? 'dome';
  if (tree === 'dome') villageTree(env, x + w * 0.16, y - h * 0.7, 0.8, R, true);
  else if (tree === 'pollard') pollard(env, x + w * 0.2, y - h * 0.7, 0.7, R, { lean: 0.25 });
  const n = o.reeds ?? 9;
  if (n > 0) {
    rushes(env, x - w * 0.22, y - 0.5, 0.26, R, n, w * 1.1);
    rushes(env, x + w * 0.34, y - 0.2, 0.2, R, Math.ceil(n * 0.6), w * 0.6);
  }
}

/**
 * A rest pavilion on a ridge: four posts under one hipped roof, open on every side, a tree or two beside it and a
 * traveller sitting in its shade, his staff against a post. (x, y) the ground at its front-left foot.
 */
export function restPavilion(env: Env, x: number, y: number, own: Streams, key: string, o: { far?: number } = {}) {
  const far = o.far ?? 0.25;
  noiseTable();
  villageTree(env, x - 12, y - 3, 1.05, own(key, 'tree', 1), far > 0.3);
  hall(env, x, y, 20, 7.5, own(key, 'pavilion'), { far, roof: 'hip', front: 'shop', wideShop: true, d: 9, k: 0.92 });
  villageTree(env, x + 31, y - 2, 0.85, own(key, 'tree', 2), true);
  const F = new Ink(env.ctx);
  folk(F, env, x + 9, y + 0.6, 0.9, own(key, 'rester'), { pose: 'sit', shadow: false, flip: false });
  F.flush();
}

/**
 * People on a road: each [dx, kind] stands dx world px along from x, on `ground` (the road's line at a world x). Kinds:
 * 'staff' (a walker with a staff), 'pack' (a porter under his pack), 'pole' (a carrying pole across his shoulders),
 * 'donkey' (a laden donkey, its driver a step behind it). They face `dir` (1: east).
 */
export function wayfarers(env: Env, x: number, ground: (x: number) => number, own: Streams, key: string, who: ReadonlyArray<readonly [number, 'staff' | 'pack' | 'pole' | 'donkey']>, dir: 1 | -1 = 1, s = 1) {
  noiseTable();
  const F = new Ink(env.ctx);
  who.forEach(([dx, kind], i) => {
    const px = x + dx, py = ground(px);
    if (kind === 'donkey') {
      donkey(F, env, px + dir * 9, py + 0.5, s, own(key, 'donkey', i), { load: true, flip: dir < 0 });
      folk(F, env, px, py + 1, s, own(key, 'driver', i), { load: 'staff', hat: 'cone', flip: dir < 0 });
    } else folk(F, env, px, py + 0.8, s, own(key, kind, i), { load: kind, flip: dir < 0, hat: kind === 'pole' ? 'cone' : undefined });
  });
  F.flush();
}

/**
 * A plank bridge over a narrow water: a deck of two planks on trestles, a little arched, a single handrail on the far
 * side. From a to b (world px, the deck's two ends).
 */
export function plankBridge(env: Env, a: Pt, b: Pt, R: Rng, o: { far?: number; water?: number } = {}) {
  const { ctx, ink } = env;
  const { C, rgba } = ink;
  noiseTable();
  const A = alphaOf(o.far ?? 0.2);
  const B = new Ink(ctx);
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9));
  const at = (t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t) - Math.sin(Math.PI * t) * 2.4];
  const deck: Pt[] = [];
  for (let i = 0; i <= 12; i++) deck.push(at(i / 12));
  const water = o.water ?? Math.max(a[1], b[1]) + 6;
  for (let i = 1; i < n; i++) {
    const p = at(i / n);
    B.line(rgba(C.ink, 0.6 * A), 0.55, [[p[0] - 1.2, p[1] + 0.4], [p[0] - 1.9, water]], 0);
    B.line(rgba(C.ink, 0.45 * A), 0.45, [[p[0] + 1.6, p[1] + 0.2], [p[0] + 2.1, water - 0.8]], 0);
  }
  B.fill(rgba(mix3(C.timberM, C.ink2, 0.4), 0.75 * A), [...deck, ...deck.slice().reverse().map(([px, py]): Pt => [px + 1.2, py + 1.5])], 1);
  rib(B, rgba(C.ink, 0.7 * A), deck, { w: 0.8, tin: 0.05, tout: 0.1, wob: 0.3, dry: 0.1, seed: a[0] + 2 }, 2);
  const rail = deck.map(([px, py]): Pt => [px - 0.6, py - 4.2]);
  for (let i = 0; i <= 12; i += 3) B.line(rgba(C.ink, 0.5 * A), 0.4, [deck[i], rail[i]], 2);
  B.line(rgba(C.ink, 0.5 * A), 0.4, rail, 2);
  // (its broken mirror)
  for (let k = 0; k < 3; k++) B.line(rgba(C.ink2, (0.14 - k * 0.03) * A), 0.9, [[a[0] + 4 + R() * 6, water + 1.5 + k * 1.3], [b[0] - 4 - R() * 6, water + 1.7 + k * 1.3]], 0);
  B.flush();
}
