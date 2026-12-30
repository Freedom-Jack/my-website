/**
 * THE SWORD FORMATION: Home's showpiece, in the painting's own sky (Swords.tsx lays it over the band's box).
 *
 * A small cultivator on a flying sword, as his game draws him (ink-arcade's own figure: a white robe over ink, a
 * pale indigo sash, an ink head), stands in the open sky beside his mountain with a wheel of small ink swords round
 * him. The rest of his swords lie out of sight in the mist at the painting's foot. When a hand comes into the sky
 * they rise out of the mist all along the painting and go to him, he flies to the hand, and the swords follow as one
 * long river of blades in close order that bends where he turned and thins out to its tail. Where the hand rests the
 * river winds in round him as a lotus: ring on ring of blades, their points outward. A press sends them out: from
 * the river they dart past him rank after rank, from the lotus the rings open like a flower. When the hand leaves he
 * goes back to his place, and all but his wheel sink into the mist again.
 *
 * One canvas, 2D. A frame is four filled paths (every blade of one ink is one path) and the figure. Nothing runs
 * when nothing moves: the loop stops as soon as he and every blade have come to rest, and starts with the next move
 * of the hand; out of the window it does not run at all. Reduced motion and "Still the landscape": he and his
 * wheel, drawn once.
 */

const TAU = Math.PI * 2;
const INK = '12, 21, 28';
const ROBE = 'rgba(248, 250, 251, 0.97)';
const SASH = 'rgba(112, 146, 184, 0.92)';
/** The inks a blade is drawn in (the outer rings pale, the inner ones full), and the painting's azurite. */
const SHADES = [`rgba(${INK}, 0.34)`, `rgba(${INK}, 0.56)`, `rgba(${INK}, 0.84)`, 'rgba(36, 104, 158, 0.88)'];

const quiet = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('is-still');
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const ease = (t: number) => t * t * (3 - 2 * t);
/** A number in [0, 1) that is always the same for the same i. */
const hash = (i: number) => {
  const h = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return h - Math.floor(h);
};

/** Lanes of the river, across its width. */
const LANES = 13;
/** Points the river's line is read at, head to tail. */
const TRAIL = 72;

export function fly(stage: HTMLElement, canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const g: CanvasRenderingContext2D = ctx;

  let W = 0;
  let H = 0;
  let dpr = 1;

  // ---- the blades (flat arrays: one loop a frame, no objects)
  let n = 0;
  let guard = 0; // the blades of his wheel, which never leave him
  let px = new Float32Array(0); // where each blade is
  let py = new Float32Array(0);
  let pa = new Float32Array(0); // which way it points
  let lx = new Float32Array(0); // its place in the lotus, from the cultivator
  let ly = new Float32Array(0);
  let la = new Float32Array(0);
  let ring = new Float32Array(0); // its ring, 0 (inmost) to 1
  let along = new Float32Array(0); // its place down the river, 0 (head) to 1
  let lane = new Float32Array(0); // and across it, -1 to 1
  let rx = new Float32Array(0); // where it lies in the mist
  let ry = new Float32Array(0);
  let rate = new Float32Array(0); // how keenly it follows
  let shade = new Uint8Array(0);
  let len = 10; // a blade's length, px
  let reach = 600; // the river's length, px
  let spread = 40; // the river's half-width at its thickest, px
  let fade: CanvasGradient | null = null; // the mist at the foot, which the blades rise out of

  // ---- the cultivator
  const home = { x: 0, y: 0 };
  const at = { x: 0, y: 0, vx: 0, vy: 0 };
  const want = { x: 0, y: 0 };
  const range = { x0: 0, x1: 0, y0: 0, y1: 0 }; // the sky he keeps to
  let heading = 0; // the way he flies (radians)
  let facing = 1; // 1: east, -1: west
  let bank = 0;
  let flow = 0; // 0: the lotus is closed; 1: every blade is in the river
  let call = 0; // 0: the blades lie in the mist; 1: every one has come
  let hand = false; // a hand is in the sky
  let linger = 0; // a finger has lifted: until then (s) the blades stay
  let struck = -9; // when the blades were last sent out (s)
  let now = 0;

  // ---- his path, newest first, and the river's line read from it: x, y, the way it runs (a unit vector), its angle
  const path: number[] = [];
  const trail = new Float32Array(TRAIL * 5);

  function layout() {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const wide = W >= 720;
    // the sky he keeps to: under the header's words, over the mist, clear of what is inscribed at the left
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) * 16 || 56;
    range.x0 = 22;
    range.x1 = W - 22;
    range.y0 = bar + 30;
    range.y1 = H * 0.74;
    // the lotus's reach; and the sky he keeps to stands clear of what is inscribed by that much: beside it on a wide
    // window, under its line in English on a narrow one
    const outer = wide ? clamp(Math.min(H * 0.25, W * 0.3), 60, 132) : clamp(Math.min(H * 0.2, W * 0.22), 48, 90);
    const en = document.querySelector('.inscription__en');
    const eb = en ? en.getBoundingClientRect() : null;
    if (eb && eb.width > 0) {
      if (wide) range.x0 = Math.min(W * 0.56, eb.right - r.left + outer + 32);
      else range.y0 = Math.min(H * 0.62, eb.bottom - r.top + outer + 8);
    }
    range.y1 = Math.max(range.y0 + 8, range.y1);
    // where he stands when no hand is in the sky: the open sky beside his mountain
    home.x = wide ? Math.max(range.x0 + 16, W * 0.51) : W * 0.26;
    home.y = wide ? H * 0.44 : clamp(H * 0.6, range.y0, range.y1);

    const inner = Math.max(19, outer * 0.2);
    len = clamp(outer * 0.08, 7.5, 10.5);
    const step = len * 1.08; // ring to ring
    const gap = len * 0.46; // blade to blade round a ring
    const rings = Math.max(4, Math.floor((outer - inner) / step) + 1);

    const slots: Array<[number, number, number, number]> = [];
    let wheel = 0;
    for (let j = 0; j < rings; j += 1) {
      const rad = inner + j * step;
      const count = Math.floor((TAU * rad) / gap);
      for (let i = 0; i < count; i += 1) {
        const a = ((i + (j % 2) * 0.5) / count) * TAU - Math.PI / 2;
        slots.push([Math.cos(a) * rad, Math.sin(a) * rad, a, j / (rings - 1)]);
      }
      if (j === 1) wheel = slots.length;
    }
    const fresh = slots.length !== n;
    n = slots.length;
    guard = wheel;
    if (fresh) {
      px = new Float32Array(n);
      py = new Float32Array(n);
      pa = new Float32Array(n);
      lx = new Float32Array(n);
      ly = new Float32Array(n);
      la = new Float32Array(n);
      ring = new Float32Array(n);
      along = new Float32Array(n);
      lane = new Float32Array(n);
      rx = new Float32Array(n);
      ry = new Float32Array(n);
      rate = new Float32Array(n);
      shade = new Uint8Array(n);
    }
    const rows = Math.ceil(n / LANES);
    const azure = Math.round((rings - 1) * 0.56) / (rings - 1); // the one ring in azurite
    for (let i = 0; i < n; i += 1) {
      const s = slots[i]!;
      lx[i] = s[0];
      ly[i] = s[1];
      la[i] = s[2];
      ring[i] = s[3];
      // down the river: rank by rank, each rank a shallow chevron with its point forward, no two blades quite in line
      const m = (i % LANES) - (LANES - 1) / 2;
      lane[i] = (m + (hash(i) - 0.5) * 0.5) / ((LANES - 1) / 2);
      along[i] = Math.min(1, (Math.floor(i / LANES) + Math.abs(m) * 0.2 + hash(i + 0.5) * 0.3) / rows);
      // in the mist: anywhere along the painting's foot, under its edge
      rx[i] = hash(i * 1.618 + 9) * W;
      ry[i] = H + 12 + hash(i * 2.71 + 3) * 36;
      rate[i] = 6.5 + hash(i * 0.37 + 1) * 5.5;
      shade[i] = Math.abs(s[3] - azure) < 1e-6 ? 3 : s[3] < 0.36 ? 2 : s[3] < 0.72 ? 1 : 0;
    }
    reach = Math.min(W * 0.66, rows * len * 1.5);
    spread = clamp(H * 0.105, 26, 52);
    fade = g.createLinearGradient(0, H * 0.74, 0, H * 0.97);
    fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 1)');
    return fresh;
  }

  /** Everything where it rests: he in his place, his wheel round him, every other blade in the mist. */
  function rest(arrive = false) {
    at.x = home.x;
    at.y = home.y;
    at.vx = 0;
    at.vy = 0;
    want.x = home.x;
    want.y = home.y;
    flow = 0;
    call = 0;
    heading = 0;
    facing = 1;
    bank = 0;
    path.length = 0;
    for (let i = 0; i < n; i += 1) {
      const wheel = i < guard && !arrive;
      px[i] = wheel ? at.x + lx[i]! : rx[i]!;
      py[i] = wheel ? at.y + ly[i]! : ry[i]!;
      pa[i] = wheel ? la[i]! : -Math.PI / 2;
    }
  }

  /** The river's line: TRAIL points down his path, head first, evenly spaced over the river's length as it now is. */
  function readTrail(span: number) {
    const stepLen = span / (TRAIL - 1);
    let x = at.x;
    let y = at.y;
    let dx = Math.cos(heading);
    let dy = Math.sin(heading);
    let p = 0; // index into path (pairs)
    let left = 0; // what is left of the stretch we are on
    for (let m = 0; m < TRAIL; m += 1) {
      if (m > 0) {
        let need = stepLen;
        while (need > 0) {
          if (left <= 0) {
            if (p >= path.length) break; // (the path's end: the river goes no further than he has flown)
            const nx = path[p]!;
            const ny = path[p + 1]!;
            p += 2;
            left = Math.hypot(nx - x, ny - y);
            if (left > 1e-3) {
              dx = (x - nx) / left;
              dy = (y - ny) / left;
            } else left = 0;
            continue;
          }
          const take = Math.min(left, need);
          x -= dx * take;
          y -= dy * take;
          left -= take;
          need -= take;
        }
      }
      trail[m * 5] = x;
      trail[m * 5 + 1] = y;
    }
    // the way the line runs at each point, taken over its neighbours, so a hand that shakes does not shake the river
    for (let m = 0; m < TRAIL; m += 1) {
      const a = Math.max(0, m - 2);
      const b = Math.min(TRAIL - 1, m + 2);
      let tx = trail[a * 5]! - trail[b * 5]!;
      let ty = trail[a * 5 + 1]! - trail[b * 5 + 1]!;
      const d = Math.hypot(tx, ty);
      if (d > 1e-3) {
        tx /= d;
        ty /= d;
      } else {
        tx = Math.cos(heading);
        ty = Math.sin(heading);
      }
      trail[m * 5 + 2] = tx;
      trail[m * 5 + 3] = ty;
      trail[m * 5 + 4] = Math.atan2(ty, tx);
    }
  }

  /** One step of the clock. Says whether anything is still moving. */
  function step(dt: number): boolean {
    now += dt;
    if (linger && now > linger) release();
    // he follows the hand: a spring that never overshoots
    const w = 7.5;
    at.vx += (w * w * (want.x - at.x) - 2 * w * at.vx) * dt;
    at.vy += (w * w * (want.y - at.y) - 2 * w * at.vy) * dt;
    const speed = Math.hypot(at.vx, at.vy);
    const ox = at.x;
    const oy = at.y;
    at.x += at.vx * dt;
    at.y += at.vy * dt;
    if (speed > 24) {
      let d = Math.atan2(at.vy, at.vx) - heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      heading += d * Math.min(1, dt * 10);
      if (Math.abs(at.vx) > 40) facing = at.vx > 0 ? 1 : -1;
    }
    bank += (clamp(at.vy / 900, -0.4, 0.4) * facing - bank) * Math.min(1, dt * 6);
    // his path: a point for every few pixels flown
    if (!path.length || Math.hypot(path[0]! - at.x, path[1]! - at.y) > 3) {
      path.unshift(ox, oy);
      if (path.length > 1200) path.length = 1200;
    }
    // the blades come while a hand is in the sky, and go back when it has left
    const calling = hand ? 1 : 0;
    call += clamp(calling - call, -dt * 0.8, dt * 1.35);
    // the river runs out while he flies, and winds in when he rests
    const away = Math.hypot(want.x - at.x, want.y - at.y);
    const flying = speed > 70 || away > 28;
    flow = clamp(flow + (flying ? dt * 1.9 : -dt * 1.2), 0, 1);
    if (flow === 0 && !flying) path.length = 0; // (the next river starts from here, not from where he has been)
    // (no longer than the way he has flown since he last rested: it runs out behind him as he goes)
    let flown = 0;
    for (let p = 0, qx = at.x, qy = at.y; p < path.length && flown < reach; p += 2) {
      flown += Math.hypot(path[p]! - qx, path[p + 1]! - qy);
      qx = path[p]!;
      qy = path[p + 1]!;
    }
    readTrail(Math.min(reach * (0.16 + 0.84 * flow), flown));

    const since = now - struck;
    const cap = 1500 * dt; // (the furthest a blade goes in one frame)
    const hx = Math.cos(heading);
    const hy = Math.sin(heading);
    let moving = flying || flow > 0 || speed > 0.5 || since < 1.7 || Math.abs(calling - call) > 1e-3 || linger > 0;
    for (let i = 0; i < n; i += 1) {
      const k = along[i]!;
      // has it come out of the mist? (his wheel never left; the head of the river comes first)
      const s = i < guard ? 1 : ease(clamp(call * 1.8 - k * 0.8, 0, 1));
      // how far into the river it is: the head leaves the lotus first and comes home last
      const f = ease(clamp((flow - k * 0.56) / 0.44, 0, 1));
      // its place in the lotus (a press opens the rings, the inmost first)...
      let bloom = 0;
      const tb = since - ring[i]! * 0.34;
      if (tb > 0 && tb < 1.15) bloom = Math.sin((tb / 1.15) * Math.PI) ** 1.6;
      const open = 1 + bloom * 0.6;
      let tx = at.x + lx[i]! * open;
      let ty = at.y + ly[i]! * open;
      let ta = la[i]! + bloom * 0.5;
      if (f > 0) {
        // ...and in the river: down its line, across it by its lane, thick behind the neck and thin at the tail
        const u = k * (TRAIL - 1);
        const m = Math.min(TRAIL - 2, Math.floor(u));
        const t = u - m;
        const o = m * 5;
        const sx = trail[o]! + (trail[o + 5]! - trail[o]!) * t;
        const sy = trail[o + 1]! + (trail[o + 6]! - trail[o + 1]!) * t;
        const body = spread * Math.min(1, 0.14 + k * 6.5) * (1 - k * 0.74);
        const sway = Math.sin(k * 8 - now * 2.4) * spread * 0.2 * flow * (0.25 + k);
        const off = lane[i]! * body + sway;
        let qx = sx - trail[o + 3]! * off;
        let qy = sy + trail[o + 2]! * off;
        let qa = trail[o + 4]!;
        // a press, in the river: rank after rank darts out past him and falls back
        const ts = since - k * 0.6;
        if (ts > 0 && ts < 0.36) {
          const out = Math.sin((ts / 0.36) * Math.PI);
          const far = 110 + 90 * (1 - k);
          qx += (at.x + hx * far - hy * lane[i]! * 10 - qx) * out;
          qy += (at.y + hy * far + hx * lane[i]! * 10 - qy) * out;
          qa = heading;
        }
        tx += (qx - tx) * f;
        ty += (qy - ty) * f;
        let d = qa - ta;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        ta += d * f;
      }
      if (s < 1) {
        tx = rx[i]! + (tx - rx[i]!) * s;
        ty = ry[i]! + (ty - ry[i]!) * s;
      }
      const dx = tx - px[i]!;
      const dy = ty - py[i]!;
      const d2 = dx * dx + dy * dy;
      const c = Math.min(1, dt * rate[i]! * (1 + f * 0.6));
      let mx = dx * c;
      let my = dy * c;
      const mm = mx * mx + my * my;
      if (mm > cap * cap) {
        const q = cap / Math.sqrt(mm);
        mx *= q;
        my *= q;
      }
      px[i] = px[i]! + mx;
      py[i] = py[i]! + my;
      // a blade that has far to go flies point first; in its place it points as the formation does
      const aim = d2 > 90 ? Math.atan2(dy, dx) : ta;
      let da = aim - pa[i]!;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      pa[i] = pa[i]! + da * Math.min(1, dt * 13);
      if (!moving && (d2 > 0.05 || Math.abs(da) > 0.01)) moving = true;
    }
    return moving;
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // every blade of one ink is one path: a slim blade, its guard, its grip
    const L = len;
    const h = Math.max(0.5, L * 0.058);
    const foot = H + L;
    for (let s = 0; s < SHADES.length; s += 1) {
      g.beginPath();
      for (let i = 0; i < n; i += 1) {
        if (shade[i] !== s) continue;
        const y = py[i]!;
        if (y > foot) continue; // (in the mist, under the painting's edge)
        const x = px[i]!;
        const c = Math.cos(pa[i]!);
        const sn = Math.sin(pa[i]!);
        // (f: forward along the blade, w: across it)
        const fx = c * L;
        const fy = sn * L;
        const wx = -sn * h;
        const wy = c * h;
        g.moveTo(x + fx * 0.56, y + fy * 0.56);
        g.lineTo(x + fx * 0.14 + wx, y + fy * 0.14 + wy);
        g.lineTo(x - fx * 0.2 + wx * 0.8, y - fy * 0.2 + wy * 0.8);
        g.lineTo(x - fx * 0.21 + wx * 2.6, y - fy * 0.21 + wy * 2.6);
        g.lineTo(x - fx * 0.28 + wx * 2.6, y - fy * 0.28 + wy * 2.6);
        g.lineTo(x - fx * 0.28 + wx * 0.55, y - fy * 0.28 + wy * 0.55);
        g.lineTo(x - fx * 0.46 + wx * 0.5, y - fy * 0.46 + wy * 0.5);
        g.lineTo(x - fx * 0.46 - wx * 0.5, y - fy * 0.46 - wy * 0.5);
        g.lineTo(x - fx * 0.28 - wx * 0.55, y - fy * 0.28 - wy * 0.55);
        g.lineTo(x - fx * 0.28 - wx * 2.6, y - fy * 0.28 - wy * 2.6);
        g.lineTo(x - fx * 0.21 - wx * 2.6, y - fy * 0.21 - wy * 2.6);
        g.lineTo(x - fx * 0.2 - wx * 0.8, y - fy * 0.2 - wy * 0.8);
        g.lineTo(x + fx * 0.14 - wx, y + fy * 0.14 - wy);
        g.closePath();
      }
      g.fillStyle = SHADES[s]!;
      g.fill();
    }
    figure();
    // the mist at the painting's foot: what is in it is not seen
    if (fade) {
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = fade;
      g.fillRect(0, H * 0.72, W, H * 0.28 + 1);
      g.globalCompositeOperation = 'source-over';
    }
  }

  /** The cultivator on his sword: ink-arcade's own drawing of him, at the painting's scale. */
  function figure() {
    const s = clamp(len / 10.5, 0.74, 1);
    const speed = Math.hypot(at.vx, at.vy);
    const stream = clamp(speed / 520, 0, 1);
    const lean = clamp((at.vx / 1400) * facing, -0.2, 0.3);
    g.save();
    g.translate(at.x, at.y + 12 * s);
    g.rotate(bank);
    g.scale(facing * s, s);
    // the blade, the guard and the grip
    g.fillStyle = 'rgba(60, 78, 92, 0.95)';
    g.beginPath();
    g.moveTo(-12, -0.95);
    g.lineTo(13.5, -0.7);
    g.lineTo(17.5, 0.05);
    g.lineTo(13.5, 0.75);
    g.lineTo(-12, 0.95);
    g.closePath();
    g.fill();
    g.strokeStyle = `rgba(${INK}, 0.9)`;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(-12.2, -2.6);
    g.lineTo(-12.2, 2.6);
    g.stroke();
    g.strokeStyle = 'rgba(56, 72, 100, 0.95)';
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(-12.4, 0);
    g.lineTo(-16.6, 0.15);
    g.stroke();
    // the figure, standing on the blade, leaning into the flight
    g.translate(-1, -0.8);
    g.rotate(lean);
    // the sash, streaming behind
    g.strokeStyle = SASH;
    g.lineWidth = 1.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-3.6, -13.2);
    g.quadraticCurveTo(-9 - stream * 9, -13.6 + stream * 2, -12 - stream * 16, -10.5 - stream * 2.5);
    g.stroke();
    // the sleeve trailing behind
    g.fillStyle = ROBE;
    g.strokeStyle = `rgba(${INK}, 0.34)`;
    g.lineWidth = 0.75;
    g.beginPath();
    g.moveTo(-2.6, -22.2);
    g.quadraticCurveTo(-7 - stream * 3, -20, -9.5 - stream * 4, -15.4);
    g.lineTo(-7.6 - stream * 3, -14.6);
    g.quadraticCurveTo(-5.4, -17, -3.4, -18.2);
    g.closePath();
    g.fill();
    g.stroke();
    // the robe
    const hem = -6.4 - stream * 5.5;
    g.beginPath();
    g.moveTo(-3.6, -23.5);
    g.lineTo(2.8, -24);
    g.quadraticCurveTo(4.1, -21, 3.6, -18.4);
    g.lineTo(2.7, -13);
    g.quadraticCurveTo(4.4, -6.5, 5.6, -1);
    g.quadraticCurveTo(0.6, 0.1, hem, -1.8);
    g.quadraticCurveTo(-4.6, -7, -3.9, -13);
    g.quadraticCurveTo(-4.5, -18.5, -3.6, -23.5);
    g.closePath();
    g.fillStyle = ROBE;
    g.fill();
    // its edges: the shade side and the hem in ink, the lit side faint, as the painting's robes are
    g.strokeStyle = `rgba(${INK}, 0.55)`;
    g.lineWidth = 0.85;
    g.beginPath();
    g.moveTo(2.8, -24);
    g.quadraticCurveTo(4.1, -21, 3.6, -18.4);
    g.lineTo(2.7, -13);
    g.quadraticCurveTo(4.4, -6.5, 5.6, -1);
    g.quadraticCurveTo(0.6, 0.1, hem, -1.8);
    g.stroke();
    g.strokeStyle = `rgba(${INK}, 0.3)`;
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(hem, -1.8);
    g.quadraticCurveTo(-4.6, -7, -3.9, -13);
    g.quadraticCurveTo(-4.5, -18.5, -3.6, -23.5);
    g.stroke();
    // the sash at the waist
    g.strokeStyle = SASH;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-3.9, -13.3);
    g.lineTo(2.8, -13.5);
    g.stroke();
    // the near arm, raised in the sword hand's sign
    g.fillStyle = ROBE;
    g.strokeStyle = `rgba(${INK}, 0.5)`;
    g.lineWidth = 0.75;
    g.beginPath();
    g.moveTo(1.8, -22.6);
    g.quadraticCurveTo(5.4, -20.4, 6.4, -18.2);
    g.lineTo(8.3, -20.6);
    g.lineTo(9, -19.8);
    g.quadraticCurveTo(7.6, -16.4, 5.6, -15.8);
    g.quadraticCurveTo(3.4, -17.6, 2.2, -19);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = `rgba(${INK}, 0.7)`;
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(8.6, -20.3);
    g.lineTo(9.6, -22.6);
    g.stroke();
    // the head: ink, with the topknot
    g.fillStyle = `rgba(${INK}, 0.88)`;
    g.beginPath();
    g.ellipse(0.7, -27.3, 2.45, 2.75, 0.1, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(-0.3, -30.5, 1.25, 1.05, 0, 0, TAU);
    g.fill();
    g.restore();
  }

  // ---- the loop: it runs only while something moves, and only in the window
  let running = false;
  let raf = 0;
  let last = 0;
  let seen = false;
  const frame = (t: number) => {
    raf = 0;
    const dt = Math.min(0.034, Math.max(0.001, (t - last) / 1000));
    last = t;
    const moving = step(dt);
    draw();
    if (moving && seen && !document.hidden) raf = requestAnimationFrame(frame);
    else {
      running = false;
      stage.removeAttribute('data-moving');
    }
  };
  const wake = () => {
    if (running || !seen || quiet()) return;
    running = true;
    stage.setAttribute('data-moving', '');
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  // ---- the hand
  /** Is the sky still at the page's top? (Once the page is read it has gone up with it, and nothing answers.) */
  const open = () => !quiet() && window.scrollY < H * 0.3;
  const point = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    want.x = clamp(e.clientX - r.left, range.x0, range.x1);
    want.y = clamp(e.clientY - r.top, range.y0, range.y1);
  };
  function release() {
    linger = 0;
    if (!hand) return;
    hand = false;
    want.x = home.x;
    want.y = home.y;
    wake();
  }
  const onMove = (e: PointerEvent) => {
    if (!open()) return;
    if (e.pointerType === 'touch' && !hand) return; // (a finger passing over on its way down the page)
    hand = true;
    linger = 0;
    point(e);
    wake();
  };
  const onDown = (e: PointerEvent) => {
    if (!open() || e.pointerType !== 'mouse') return;
    hand = true;
    point(e);
    struck = now;
    wake();
  };
  // a finger: a tap calls him there and sends the blades out; they stay a while after it has lifted
  const onUp = (e: PointerEvent) => {
    if (!open() || e.pointerType === 'mouse') return;
    if (!hand) struck = now + 0.55;
    hand = true;
    point(e);
    linger = now + 2.6;
    wake();
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') release();
  };
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointerleave', onLeave);

  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) seen = e.isIntersecting;
      if (seen) wake();
      else release();
    },
    { threshold: 0.15 },
  );
  io.observe(stage);

  const ro = new ResizeObserver(() => {
    const r = stage.getBoundingClientRect();
    if (Math.abs(r.width - W) < 0.5 && Math.abs(r.height - H) < 0.5) return;
    const fresh = layout();
    if (fresh || !running) rest();
    draw();
  });
  // ("Still the landscape", pressed while the blades fly: he stands in his place, his wheel round him)
  const mo = new MutationObserver(() => {
    if (!quiet()) return;
    cancelAnimationFrame(raf);
    raf = 0;
    running = false;
    hand = false;
    linger = 0;
    rest();
    draw();
    stage.removeAttribute('data-moving');
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const onShow = () => {
    if (!document.hidden) wake();
  };
  document.addEventListener('visibilitychange', onShow);

  layout();
  // he arrives: his wheel comes up out of the mist to him, once
  rest(!quiet());
  draw();
  ro.observe(stage);
  stage.setAttribute('data-swords', String(n));

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    document.removeEventListener('visibilitychange', onShow);
    stage.removeEventListener('pointermove', onMove);
    stage.removeEventListener('pointerdown', onDown);
    stage.removeEventListener('pointerup', onUp);
    stage.removeEventListener('pointerleave', onLeave);
  };
}
