// sets/retreat.ts — About (stretch 1): where he lives. The river has just come out from under his mountain; on its
// far bank, a morning's walk above the town, his own house stands among old trees: a lime-washed courtyard wall with
// its gate and the courtyard's tree over it, the hall behind, the study beside it with its front open to the water, a
// thatched kitchen at the end, an open pavilion at the water's edge, halls of the back row paler behind. Willows lean over the bank at both its ends;
// stone steps go down to his boat. He sits at the water's edge under the west willow; a visitor waits at the gate;
// on the bank road east a man leads a donkey toward the town. East of the house the fields step down to the water,
// and a last thatched farmhouse stands pale before the town begins. On the near bank, two willows and the reeds.
// Life: a thread of smoke from the kitchen, the river's shimmer, the willows' sway.
//
// Drawn with the town's own kit (sets/market.ts: its houses, walls, trees, boats and people, at the town's scale and
// in its inks), so the two places are one painting: this is the country the town grows out of, as the Qingming scroll
// opens on farmsteads before it reaches the bridge.
//
// A figure set (figures.ts, THE SET API): meta + draw(env), in world px.

import { REF_PX, VH_PX, SCENE_FIELDS, sceneField, planeTop, streams, vnoise, mix, mix3, smooth, anchor, bounds, type Env, type FigureMeta, type Pt } from '../figures';
import { el } from '../../elements';
import { restPavilion, wayfarers, punt } from './reach';
import { Ink, noiseTable, nz, villageTree, softPatch, rib, brokenRuns, folk, donkey, hall, wallGate, willowT, pollard, dotTreeT, craft } from './market';

/** The set's stretch: every world x below is K + its offset. */
const K = 1;
export const meta: FigureMeta = { rect: [K + 0.08, K + 1.14, 0.1, 0.8], plane: 2, phase: 1 };

const SEED = 23;
/** The river's waterline (scene height: compose.ts SCENES, the valley's water). */
const LEVEL = 0.289;

export function* draw(env: Env) {
  const { ctx, P, ink } = env;
  const { C, rgba } = ink;
  noiseTable();
  const own = streams(SEED);
  const X = (u: number) => u * REF_PX, Y = (y: number) => (1 - y) * VH_PX;
  const f = new Float32Array(SCENE_FIELDS);
  // the river's two banks at x (world px): the far one is the scroll's horizon; the near one, land below it
  // (west of where the river first shows there is no waterline: the bank's line runs on at the river's own level, the
  // ground the way down from the mountain is on)
  const banks = (x: number): [number, number] => { sceneField(x / REF_PX, P, f); const far = Y(f[1] > 0 ? f[1] : LEVEL); return [far, f[7] > 0 ? Y(f[7]) : far + 72]; };
  const farB = (x: number) => banks(x)[0] + (vnoise(x / 60, 0.2, 15) - 0.5) * 2.5 + (vnoise(x / 64, 3.3, 22) - 0.5) * 8 + (vnoise(x / 21, 1.1, 23) - 0.5) * 3;
  const nearB = (x: number) => banks(x)[1] + (vnoise(x / 55, 0.8, 16) - 0.5) * 3 + (vnoise(x / 240, 2.7, 19) - 0.5) * 14;
  // where the house stands, and how much of the place stands at x (it thins to open country at both ends)
  const hx = X(K + 0.585);
  const near = (x: number) => Math.exp(-(((x - hx) / 150) ** 2));
  const yard = (x: number) => farB(x) - 3 - 9 * near(x);          // the ground the house's front row stands on
  const x0 = X(K + 0.16), x1 = X(K + 1.06);

  // ---- the far bank: the house's own ground in paper, the earth bank along the water in a broken line, reeds
  const top: Pt[] = [], bot: Pt[] = [];
  for (let x = x0; x <= x1; x += 6) { top.push([x, farB(x)]); bot.push([x, nearB(x)]); }
  const G = new Ink(ctx);
  const ground = top.filter((p) => Math.abs(p[0] - hx) < 230);
  G.fill(rgba(C.paper, 0.6), [...ground.map(([x, y]): Pt => [x, y - 3 - 12 * near(x) - 2 * nz(x * 0.05)]), ...ground.slice().reverse()], 0);
  const Re = own('far bank');
  for (const seg of brokenRuns(top, Re, 40, 160, 18)) rib(G, rgba(C.ink, 0.3), seg.map(([x, y]) => [x, y + 0.6]), { w: 0.9, tin: 0.3, tout: 0.4, wob: 0.8, dry: 0.35, seed: seg[0][0] + 3 }, 1);
  for (let i = 0; i < top.length; i += 2) {
    if (Re() < 0.6 || Math.abs(top[i][0] - X(K + 0.6)) < 26) continue;
    const [rx, ry] = top[i], hgt = 3 + Re() * 5;
    G.line(rgba(C.ink, 0.32), 0.45, [[rx, ry + 1], [rx + (Re() - 0.4) * 2.4, ry + 1 - hgt]], 2);
  }
  // the stone steps down to his boat
  const sx = X(K + 0.6), sy = farB(sx);
  G.fill(rgba(mix3(C.ink2, C.white, 0.5), 0.55), [[sx - 6, sy - 0.5], [sx + 6, sy - 0.5], [sx + 4.5, sy + 4], [sx - 4.5, sy + 4]], 1);
  for (let i = 1; i < 4; i++) G.line(rgba(C.ink, 0.35), 0.4, [[sx - 6 + i * 0.4, sy + i * 1.1], [sx + 6 - i * 0.4, sy + i * 1.1]], 2);
  G.flush();
  anchor(env, 'shimmer', bounds([top, bot]));
  yield;

  // ---- behind the house: the back row's hall, pale, and the trees of the garden over the roofs
  villageTree(env, hx - 96, yard(hx - 96) - 9, 1.15, own('tree', 'back', 1), true);
  villageTree(env, hx + 6, yard(hx) - 15, 1.3, own('tree', 'back', 2), true);
  villageTree(env, hx + 92, yard(hx + 92) - 10, 1.05, own('tree', 'back', 3), true);
  hall(env, hx - 58, yard(hx - 40) - 10, 34, 10.5, own('hall', 'back'), { far: 0.6, roof: 'hip', front: 'window', k: 0.8 });
  hall(env, hx + 34, yard(hx + 50) - 9, 30, 9.5, own('hall', 'back', 2), { far: 0.55, roof: 'hip', front: 'blank', k: 0.8 });
  villageTree(env, hx - 44, yard(hx - 44) - 14, 1.0, own('tree', 'back', 4), true);
  villageTree(env, hx + 62, yard(hx + 62) - 13, 1.2, own('tree', 'back', 5));
  villageTree(env, hx - 128, yard(hx - 128) - 4, 0.9, own('tree', 'back', 6));
  yield;

  // ---- the house: the hall at the west, the courtyard wall and its gate, the study with its front open to the
  // water, the thatched kitchen at the east end
  hall(env, hx - 84, yard(hx - 66), 38, 12, own('hall'), { far: 0.1, roof: 'hip', front: 'window', k: 0.95 });
  wallGate(env, hx - 42, yard(hx - 24) + 1, 40, 8.5, own('wall'), { far: 0.05, k: 1 });
  hall(env, hx + 2, yard(hx + 18), 36, 11, own('study'), { far: 0.05, roof: 'hip', front: 'shop', k: 1 });
  const kx = hx + 46, ky = yard(kx + 12) + 1;
  hall(env, kx, ky, 24, 8.5, own('kitchen'), { far: 0.15, thatch: true, roof: 'hip', front: 'door', d: 10, k: 0.85 });
  anchor(env, 'smoke', { x: kx + 2, y: ky - 42, w: 18, h: 30 }, { src: [kx + 14, ky - 13] });
  // the pavilion at the water's edge, east of the steps: open on every side, where he sits of an evening
  hall(env, hx + 30, farB(hx + 40) - 1, 20, 7.5, own('pavilion'), { far: 0, roof: 'hip', front: 'shop', wideShop: true, d: 9, k: 1 });
  yield;

  // ---- the old trees round it: the great willow at the west end over the water, a taller one at the east, dot
  // trees and a pollard along the bank
  const w1 = willowT(env, hx - 112, yard(hx - 112) + 3, 1.25, own('willow', 1), { form: 'wide', lean: 0.2 });
  anchor(env, 'willow', w1.box, { foot: [hx - 112, yard(hx - 112) + 3], s: 1.25, sway: 1.2 });
  const w2 = willowT(env, hx + 86, yard(hx + 86) + 2, 0.95, own('willow', 2), { form: 'tall' });
  anchor(env, 'willow', w2.box, { foot: [hx + 86, yard(hx + 86) + 2], s: 0.95, sway: 1.2 });
  dotTreeT(env, hx + 110, yard(hx + 110), 0.85, own('dot', 1), { green: true, clusters: 6 });
  dotTreeT(env, hx + 128, yard(hx + 128) + 1, 0.62, own('dot', 2), { clusters: 5 });
  pollard(env, hx - 150, farB(hx - 150) - 1, 0.8, own('pollard', 1), { lean: -0.2 });
  yield;

  // ---- his boat at the steps (its mast laid down), and the people: he sits at the water's edge under the great
  // willow; a visitor stands at the gate; east along the bank road a man leads a loaded donkey toward the town
  const boat = craft(env, sx - 52, sy + 11, 54, own('boat'), { s: 0.8, mast: 'down', cabin: true, dir: 1 });
  void boat;
  const F = new Ink(ctx);
  folk(F, env, hx - 100, yard(hx - 100) + 6, 1.05, own('him'), { pose: 'sit', flip: false });
  folk(F, env, hx - 14, yard(hx - 14) + 5, 1.0, own('visitor'), { pose: 'stand', load: 'staff', flip: true });
  const rdx = X(K + 0.79), rdy = farB(rdx) - 3;
  donkey(F, env, rdx + 9, rdy + 0.5, 1.0, own('donkey'), { load: true });
  folk(F, env, rdx, rdy + 1, 1.0, own('driver'), { load: 'staff', hat: 'cone' });
  F.flush();
  yield;

  // ---- east of the house: the fields stepping down to the water, a grove, and a last farmhouse, pale, before the
  // town begins
  {
    const Rf = own('fields');
    const Bf = new Ink(ctx);
    for (const [u, n] of [[K + 0.72, 3], [K + 0.855, 3]] as const) {
      const fx = X(u), fy = farB(fx) - 2;
      for (let i = 0; i < n; i++) {
        const y = fy - 9 + i * 3.2, xa = fx - 36 + Rf() * 10, xb = fx + 40 - Rf() * 12;
        rib(Bf, rgba(C.ink, 0.2), [[xa, y], [mix(xa, xb, 0.5), y + 0.4], [xb, y + 0.2]], { w: 0.6, tin: 0.2, tout: 0.3, dry: 0.4, seed: 70 + i + u }, 1);
      }
    }
    Bf.flush();
    const ex = X(K + 0.9), ey = farB(ex) - 5;
    villageTree(env, ex - 22, ey - 2, 0.9, own('tree', 'east', 1), true);
    hall(env, ex - 10, ey, 24, 8.5, own('farmhouse'), { far: 0.45, thatch: true, roof: 'hip', front: 'door', d: 10, k: 0.7 });
    willowT(env, ex + 34, ey + 3, 0.7, own('willow', 3), { form: 'tall' });
    // west of the house, toward the mountain: a lone pollard and a dot tree where the river comes out of the mist
    dotTreeT(env, X(K + 0.33), farB(X(K + 0.33)) - 1, 0.7, own('dot', 3), { green: true, clusters: 5 });
    pollard(env, X(K + 0.27), farB(X(K + 0.27)) - 1, 0.6, own('pollard', 2), { lean: 0.15 });
  }
  yield;

  // ---- the valley's two reaches (sets/reach.ts). West, the way down from his mountain: a rest pavilion on the low
  // ridge where the river first shows, a man sitting in it, and two walkers on the bank road, on their way to the
  // house. East, the way on to the town: a loaded boat going down the river, a porter on the road behind the
  // farmhouse.
  if (el('reaches')) {
    // (the ridge's top between u .26 and .36: the pavilion stands on the crest, as Home's hut does on its crag)
    let ru = K + 0.31, ry = -Infinity;
    for (let u = K + 0.26; u <= K + 0.36; u += 0.004) { const h = planeTop(2, u, P); if (h > ry) { ry = h; ru = u; } }
    restPavilion(env, X(ru) - 10, Y(ry) + 1.5, own, 'rest', { far: 0.3 });
    wayfarers(env, X(K + 0.415), (x) => farB(x) - 3, own, 'walkers', [[0, 'staff'], [13, 'pack']], 1);
    punt(env, X(K + 0.955), mix(farB(X(K + 0.955)), nearB(X(K + 0.955)), 0.42), own('boat', 'down river'), own, 'down river', { dir: 1, s: 0.8, L: 46, mate: true });
    wayfarers(env, X(K + 0.975), (x) => farB(x) - 3, own, 'porter', [[0, 'pole']], 1);
  }
  yield;

  // ---- the near bank: land, toned with ink and torn into the paper below, its edge a broken line; two willows on
  // it, and reeds where it goes into the mist
  {
    const Bn = new Ink(ctx);
    const nbY = banks(X(K + 0.6))[1];
    const earthC = mix3(C.earth, C.ink2, 0.35);
    const g = ctx.createLinearGradient(0, nbY - 2, 0, nbY + 80);
    g.addColorStop(0, rgba(earthC, 0.27));
    g.addColorStop(0.22, rgba(earthC, 0.15));
    g.addColorStop(0.55, rgba(earthC, 0.06));
    g.addColorStop(1, rgba(earthC, 0));
    const land = bot.filter((p) => p[0] > X(K + 0.26));
    const edge = land.map(([x, y]): Pt => [x, y + 1]);
    const foot = land.slice().reverse().map(([x, y], i): Pt => [x, y + (46 + 24 * nz(i * 0.13 + 12) + 9 * nz(i * 0.57 + 3)) * smooth(X(K + 0.26), X(K + 0.42), x)]);
    ctx.beginPath(); ctx.moveTo(edge[0][0], edge[0][1]);
    for (const p of edge) ctx.lineTo(p[0], p[1]);
    for (const p of foot) ctx.lineTo(p[0], p[1]);
    ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    softPatch(ctx, X(K + 0.28), nbY + 22, 110, 40, rgba(C.paper, 0.6));   // its west end, into the mist under the mountain
    const Rpa = own('bank green');
    for (let k = 0; k < 8; k++) {
      const px = mix(X(K + 0.36), x1 - 60, (k + 0.2 + Rpa() * 0.6) / 8), py = nearB(px) + 12 + Rpa() * 14;
      softPatch(ctx, px, py, 40 + Rpa() * 50, 6 + Rpa() * 5, rgba(mix3(C.mal, C.white, 0.3), 0.07 + Rpa() * 0.05));
    }
    const Rn = own('near bank');
    for (const seg of brokenRuns(land, Rn, 50, 180, 16)) rib(Bn, rgba(C.ink, 0.36), seg.map(([x, y]) => [x, y + 0.8]), { w: 1.0, tin: 0.25, tout: 0.4, wob: 0.8, dry: 0.3, seed: seg[0][0] + 9 }, 1);
    for (let i = 0; i < 26; i++) {
      const rx = X(K + 0.3) + Rn() * X(0.1), ry = nearB(rx) + 1 + Rn() * 4, hgt = 4 + Rn() * 7;
      Bn.line(rgba(C.ink, 0.28 + Rn() * 0.14), 0.45, [[rx, ry], [rx + (Rn() - 0.3) * 2.6, ry - hgt]], 2);
    }
    Bn.flush();
    ([[K + 0.47, 1.45, 0.3], [K + 0.5, 0.9, -0.2], [K + 0.83, 1.25, -0.25]] as const).forEach(([u, s, lean], i) => {
      const x = X(u), y = nearB(x) + 3;
      const t = willowT(env, x, y, s, own('near willow', i), { form: i === 1 ? 'tall' : 'lean', lean });
      anchor(env, 'willow', t.box, { foot: [x, y], s, sway: 1.3 });
    });
  }
  yield;
}
