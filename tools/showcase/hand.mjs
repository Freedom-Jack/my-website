// The house hand for showcase figures (docs/SHOWCASE.md): one small set of marks, drawn the same way in every
// project's picture, so
// six pictures from six repositories read as one hand. Ink on paper, a little azurite, jade for what is live.
// No words, no scripts, no outside files, no filters: a figure is a plain SVG that draws itself in once and rests.
//
//   const fig = new Fig(seed)            a 960 x 540 sheet (16:9), its own seeded wobble
//   fig.hair(points, opts)               a fine ink line through points (it draws in along its length)
//   fig.brush(x1, y1, x2, y2, w, opts)   a brush stroke: lands blunt, swells, lifts thin
//   fig.dot / ring / half / speck        a full mark, an open one, a half one, a faint one
//   fig.wash(x, y, r, colour, alpha)     a soft bloom of colour
//   fig.sheet(x, y, w, h, opts)          a small leaf of paper
//   fig.svg()                            the file's text
//
// Motion: every mark takes `at` (when it starts, ms) and `t` (how long, ms). The file's last frame is the drawing
// itself: with motion off (reduced motion, or the site's own still) nothing is hidden.

export const INK = '#0c151c';
export const INK2 = '#2b3941';
export const INK3 = '#4b5b64';
export const INK4 = '#8a9aa3';
export const INDIGO = '#244a63';
export const AZURE = '#2e79b0';
export const JADE = '#1c7d82';
export const PAPER = '#f4f2ec';
export const LEAF = '#f9faf8';
export const W = 960;
export const H = 540;

const f = (n) => (Math.round(n * 10) / 10).toString();
const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** A smooth path through points (Catmull-Rom as cubic Béziers). */
export const through = (pts, closed = false) => {
  const n = pts.length;
  const P = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1),
      p1 = P(i),
      p2 = P(i + 1),
      p3 = P(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
};

const STYLE = `
@media (prefers-reduced-motion: no-preference) {
  .d { stroke-dasharray: 1; animation: d var(--t, .9s) cubic-bezier(.45, 0, .2, 1) var(--at, 0s) backwards; }
  .f { animation: f var(--t, .5s) ease-out var(--at, 0s) backwards; }
  .p { transform-box: fill-box; transform-origin: center; animation: p var(--t, .45s) cubic-bezier(.2, .8, .3, 1.12) var(--at, 0s) backwards; }
  .s { transform-box: fill-box; transform-origin: left center; animation: s var(--t, .5s) cubic-bezier(.3, .7, .2, 1) var(--at, 0s) backwards; }
  @keyframes d { from { stroke-dashoffset: 1 } }
  @keyframes f { from { opacity: 0 } }
  @keyframes p { from { opacity: 0; transform: scale(.35) } }
  @keyframes s { from { opacity: 0; transform: scaleX(.15) } }
}`.trim();

export class Fig {
  constructor(seed = 1) {
    this.r = rng(seed);
    this.defs = [];
    this.body = [];
    this.ids = 0;
    this.end = 0; // when the last mark has finished, ms
    this.zoom = 1; // the whole drawing, larger or smaller about the sheet's middle
    this.shift = [0, 0];
  }
  jit(a) {
    return (this.r() * 2 - 1) * a;
  }
  /** class and timing for a mark */
  an(cls, at = 0, t = 500) {
    this.end = Math.max(this.end, at + t);
    return ` class="${cls}" style="--at:${Math.round(at)}ms;--t:${Math.round(t)}ms"`;
  }
  add(s) {
    this.body.push(s);
    return this;
  }

  /** A fine line through points: straight runs wobble a little, like a line ruled by hand. */
  hair(pts, { w = 2.2, c = INK, o = 0.9, amp = 0.7, step = 34, dash = null, at = 0, t = 900, cls = null } = {}) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1],
        [x2, y2] = pts[i];
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const k = Math.max(1, Math.round(L / step));
      const nx = -(y2 - y1) / L,
        ny = (x2 - x1) / L;
      for (let j = 1; j <= k; j++) {
        const u = j / k,
          a = j < k ? this.jit(amp) : 0;
        out.push([x1 + (x2 - x1) * u + nx * a, y1 + (y2 - y1) * u + ny * a]);
      }
    }
    const kind = cls ?? (dash ? 'f' : 'd');
    return this.add(
      `<path d="${through(out)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"${dash ? ` stroke-dasharray="${dash}"` : ' pathLength="1"'}${this.an(kind, at, t)}/>`,
    );
  }
  /** A line given point by point, unsmoothed (a trace). */
  trace(pts, { w = 2.2, c = INK, o = 0.9, at = 0, t = 900 } = {}) {
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');
    return this.add(
      `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" pathLength="1"${this.an('d', at, t)}/>`,
    );
  }
  /** A brush stroke from (x1, y1) to (x2, y2), `w` at its widest. */
  brush(x1, y1, x2, y2, w, { c = INK, o = 0.92, at = 0, t = 520, wob = 0.9 } = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / L,
      uy = (y2 - y1) / L,
      nx = -uy,
      ny = ux;
    const N = Math.max(7, Math.round(L / 13));
    const left = [],
      right = [];
    let drift = 0;
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      drift = drift * 0.6 + this.jit(wob) * 0.4;
      const prof = (0.44 + 0.56 * Math.sin(Math.PI * Math.pow(u, 0.7))) * (1 - 0.3 * u);
      const h = (w / 2) * prof * (1 + this.jit(0.05));
      const cx = x1 + ux * L * u + nx * drift,
        cy = y1 + uy * L * u + ny * drift;
      left.push([cx + nx * h, cy + ny * h]);
      right.push([cx - nx * h, cy - ny * h]);
    }
    const tip = [x2 + ux * w * 0.22, y2 + uy * w * 0.22];
    const heel = [x1 - ux * w * 0.3, y1 - uy * w * 0.3];
    return this.add(
      `<path d="${through([...left, tip, ...right.reverse(), heel], true)}" fill="${c}" opacity="${o}"${this.an('s', at, t)}/>`,
    );
  }
  /** The outline of a mark: a circle that is not quite one. */
  blob(x, y, r, j = 0.06, k = 9) {
    const pts = [],
      ph = this.r() * Math.PI * 2;
    for (let i = 0; i < k; i++) {
      const a = ph + (i / k) * Math.PI * 2,
        rr = r * (1 + this.jit(j));
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    return through(pts, true);
  }
  /** A full mark. */
  dot(x, y, r, { c = INK, o = 0.93, at = 0, t = 420 } = {}) {
    return this.add(`<path d="${this.blob(x, y, r)}" fill="${c}" opacity="${o}"${this.an('p', at, t)}/>`);
  }
  /** An open mark. */
  ring(x, y, r, { c = INK, o = 0.85, w = 2, fill = PAPER, at = 0, t = 420 } = {}) {
    return this.add(
      `<path d="${this.blob(x, y, r, 0.045)}" fill="${fill}" stroke="${c}" stroke-width="${w}" opacity="${o}"${this.an('p', at, t)}/>`,
    );
  }
  /** A half mark: open, its lower half inked. */
  half(x, y, r, { c = INK, o = 0.9, w = 2, at = 0, t = 420 } = {}) {
    const q = r * 0.98,
      tilt = -24 + this.jit(5);
    return this.add(
      `<g${this.an('p', at, t)} opacity="${o}"><path d="${this.blob(x, y, r, 0.045)}" fill="${PAPER}" stroke="${c}" stroke-width="${w}"/><path d="M${f(x - q)} ${f(y)}A${f(q)} ${f(q)} 0 0 0 ${f(x + q)} ${f(y)}Z" fill="${c}" transform="rotate(${f(tilt)} ${f(x)} ${f(y)})"/></g>`,
    );
  }
  /** A faint mark: something there, not yet looked at. */
  speck(x, y, r = 3.2, { c = INK4, o = 0.75, at = 0, t = 300 } = {}) {
    return this.add(`<path d="${this.blob(x, y, r, 0.1, 7)}" fill="${c}" opacity="${o}"${this.an('f', at, t)}/>`);
  }
  /** A soft bloom of colour. */
  wash(x, y, r, c = AZURE, a = 0.24, { at = 0, t = 900 } = {}) {
    const id = `w${++this.ids}`;
    this.defs.push(
      `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".55" stop-color="${c}" stop-opacity="${f(a * 0.45 * 100) / 100}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`,
    );
    return this.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id})"${this.an('f', at, t)}/>`);
  }
  /** A small leaf of paper, its edge ruled by hand. */
  sheet(x, y, w, h, { c = INK3, o = 0.75, sw = 1.8, fill = LEAF, at = 0, t = 700 } = {}) {
    const j = () => this.jit(0.9);
    const p = [
      [x + j(), y + j()],
      [x + w + j(), y + j()],
      [x + w + j(), y + h + j()],
      [x + j(), y + h + j()],
    ];
    const d = `M${p.map(([a, b]) => `${f(a)} ${f(b)}`).join('L')}Z`;
    this.add(`<path d="${d}" fill="${fill}"${this.an('f', at, t * 0.6)}/>`);
    return this.add(
      `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round" opacity="${o}" pathLength="1"${this.an('d', at, t)}/>`,
    );
  }
  svg() {
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">`,
      `<style>${STYLE}</style>`,
      this.defs.length ? `<defs>${this.defs.join('')}</defs>` : '',
      `<rect width="${W}" height="${H}" fill="${PAPER}"/>`,
      `<g transform="translate(${f(W / 2 + this.shift[0])} ${f(H / 2 + this.shift[1])}) scale(${this.zoom}) translate(${-W / 2} ${-H / 2})">`,
      ...this.body,
      '</g>',
      '</svg>',
      '',
    ]
      .filter((s, i, a) => s !== '' || i === a.length - 1)
      .join('\n');
  }
}
