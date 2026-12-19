'use client';

import { useEffect, useRef } from 'react';
import { keepPiece } from '@/features/navigation/titles';
import { SHEETS, type WrittenPiece } from './piece';

/**
 * HOME'S WRITTEN PIECE: brush writing under the painting, written before the visitor's eyes each time Home
 * arrives, then still.
 *
 * In the page it is a picture of the finished piece (so with no script, with motion reduced or the landscape
 * stilled it stands written from the first paint). Where things may move, the picture waits unseen and a canvas
 * takes its place: the brush follows each stroke's own centre line in the order and at the pace a hand writes it
 * (the sheet's numbers), and what it has passed shows the picture's own wash. Nothing is drawn twice: a mask grows
 * under the brush and the picture is laid through it.
 *
 * It begins once the painting rests (a pull, a pressed name, Back: the page can be in before the painting is),
 * any input finishes it at once, and once it stands nothing runs.
 */
type Sheet = { w: number; h: number; ms: number; s: number[][] };
type Stroke = { t: Float32Array; x: Float32Array; y: Float32Array; r: Float32Array; at: number };

const TRAVELLING = /\bis-(titling|title-fade|pulling|lifting)\b/;
/** Where the piece has a narrow sheet, the windows that take it (the picture's own `media`). */
const NARROW = '(max-width: 61.99rem)';
const quiet = () =>
  document.documentElement.classList.contains('is-still') || matchMedia('(prefers-reduced-motion: reduce)').matches;

function read(sheet: Sheet, k: number): Stroke[] {
  return sheet.s.map((row) => {
    const n = row.length / 4;
    const s: Stroke = {
      t: new Float32Array(n),
      x: new Float32Array(n),
      y: new Float32Array(n),
      r: new Float32Array(n),
      at: 0,
    };
    let t = 0;
    for (let i = 0; i < n; i++) {
      t += row[i * 4]! / 10;
      s.t[i] = t;
      s.x[i] = (row[i * 4 + 1]! / 10) * k;
      s.y[i] = (row[i * 4 + 2]! / 10) * k;
      s.r[i] = (row[i * 4 + 3]! / 10) * k;
    }
    return s;
  });
}

export function Written({ piece, alt }: { piece: WrittenPiece; alt: string }) {
  const box = useRef<HTMLDivElement>(null);
  const { wide, narrow } = SHEETS[piece];

  useEffect(() => {
    const el = box.current;
    const img = el?.querySelector('img');
    if (!el || !img) return;
    const root = document.documentElement;
    // (where the piece stands is kept for the travel away from Home, which can begin once this page is gone)
    keepPiece();
    const stand = () => {
      el.dataset.state = 'done';
      keepPiece();
    };
    // (nothing may move; or the script came so late that the picture already stands: it is not taken away again)
    if (quiet() || typeof img.decode !== 'function' || getComputedStyle(img).opacity !== '0') return stand();

    el.dataset.state = 'writing';
    let frame = 0;
    let over = false;
    let canvas: HTMLCanvasElement | null = null;
    const waits = new MutationObserver(() => begin());
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    const onInput = () => finish();
    // (a page put back at its top as it arrives is not a reader's doing: only a scroll away from the top is)
    const onScroll = () => {
      if (scrollY > 0) finish();
    };
    const onSize = () => {
      // (a window that changes size takes the picture itself: the canvas was made for the old one)
      end();
      canvas?.remove();
      stand();
    };
    const end = () => {
      over = true;
      cancelAnimationFrame(frame);
      waits.disconnect();
      for (const type of inputs) removeEventListener(type, onInput, true);
      removeEventListener('scroll', onScroll, true);
      removeEventListener('resize', onSize);
      document.removeEventListener('ink:still', onSize);
    };
    let finish = () => {
      end();
      stand();
    };
    for (const type of inputs) addEventListener(type, onInput, { capture: true, passive: true });
    addEventListener('scroll', onScroll, { capture: true, passive: true });
    addEventListener('resize', onSize);
    document.addEventListener('ink:still', onSize);

    let begun = false;
    const begin = () => {
      if (begun || over || TRAVELLING.test(root.className)) return;
      begun = true;
      waits.disconnect();
      const data = (narrow && matchMedia(NARROW).matches ? narrow : wide).data;
      Promise.all([fetch(data).then((r) => r.json() as Promise<Sheet>), img.decode()]).then(
        ([sheet]) => !over && write(sheet),
        () => finish(),
      );
    };

    const write = (sheet: Sheet) => {
      const b = img.getBoundingClientRect();
      const dpr = Math.min(3, devicePixelRatio || 1);
      const W = Math.max(1, Math.round(b.width * dpr));
      const H = Math.max(1, Math.round(b.height * dpr));
      const make = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
      const page = make();
      const art = make();
      const mask = make();
      const p = page.getContext('2d');
      const a = art.getContext('2d');
      const m = mask.getContext('2d');
      if (!p || !a || !m) return finish();
      a.imageSmoothingQuality = 'high';
      a.drawImage(img, 0, 0, W, H);
      m.fillStyle = '#000';
      const strokes = read(sheet, W / sheet.w);
      page.setAttribute('aria-hidden', 'true');
      canvas = page;
      el.append(page);

      /** The brush goes on to `now` (ms): what it newly passes is added to the mask, and the picture laid there. */
      const reach = (now: number) => {
        let x0 = W,
          y0 = H,
          x1 = 0,
          y1 = 0;
        const dab = (x: number, y: number, r: number) => {
          m.beginPath();
          m.arc(x, y, r, 0, 6.2832);
          m.fill();
          x0 = Math.min(x0, x - r);
          y0 = Math.min(y0, y - r);
          x1 = Math.max(x1, x + r);
          y1 = Math.max(y1, y + r);
        };
        for (const s of strokes) {
          const n = s.t.length;
          if (s.at >= n || now < s.t[0]!) continue;
          if (s.at === 0) {
            dab(s.x[0]!, s.y[0]!, s.r[0]!);
            s.at = n === 1 ? 1 : 1e-6;
          }
          while (s.at < n - 1) {
            const i = Math.floor(s.at);
            const span = s.t[i + 1]! - s.t[i]!;
            const to = Math.min(1, span > 0 ? (now - s.t[i]!) / span : 1);
            const from = s.at - i;
            if (to <= from) break;
            const at = (u: number) =>
              [
                s.x[i]! + (s.x[i + 1]! - s.x[i]!) * u,
                s.y[i]! + (s.y[i + 1]! - s.y[i]!) * u,
                s.r[i]! + (s.r[i + 1]! - s.r[i]!) * u,
              ] as const;
            const [ax, ay, ar] = at(from);
            const [bx, by, br] = at(to);
            const len = Math.hypot(bx - ax, by - ay) || 1;
            const nx = (ay - by) / len;
            const ny = (bx - ax) / len;
            m.beginPath();
            m.moveTo(ax + nx * ar, ay + ny * ar);
            m.lineTo(bx + nx * br, by + ny * br);
            m.lineTo(bx - nx * br, by - ny * br);
            m.lineTo(ax - nx * ar, ay - ny * ar);
            m.fill();
            dab(bx, by, br);
            x0 = Math.min(x0, ax - ar);
            y0 = Math.min(y0, ay - ar);
            x1 = Math.max(x1, ax + ar);
            y1 = Math.max(y1, ay + ar);
            s.at = to >= 1 ? i + 1 : i + to;
            if (to < 1) break;
          }
          if (s.at >= n - 1 && now >= s.t[n - 1]!) s.at = n;
        }
        if (x1 <= x0) return;
        const x = Math.max(0, Math.floor(x0) - 1);
        const y = Math.max(0, Math.floor(y0) - 1);
        const w = Math.min(W, Math.ceil(x1) + 1) - x;
        const h = Math.min(H, Math.ceil(y1) + 1) - y;
        p.save();
        p.beginPath();
        p.rect(x, y, w, h);
        p.clip();
        p.clearRect(x, y, w, h);
        p.drawImage(mask, x, y, w, h, x, y, w, h);
        p.globalCompositeOperation = 'source-in';
        p.drawImage(art, x, y, w, h, x, y, w, h);
        p.restore();
      };
      const whole = () => {
        p.clearRect(0, 0, W, H);
        p.drawImage(art, 0, 0);
        // (the two working sheets are let go; the review build keeps them for its handle below)
        if (process.env.NEXT_PUBLIC_INK_QA !== '1') mask.width = art.width = 0;
      };
      finish = () => {
        if (over) return;
        end();
        whole();
        el.dataset.state = 'written';
        // (the canvas stays as the piece; the window changing size is the one thing still listened for)
        addEventListener('resize', onSize, { once: true });
        document.addEventListener('ink:still', onSize, { once: true });
      };
      const t0 = performance.now();
      const step = (t: number) => {
        if (over) return;
        const now = t - t0;
        reach(now);
        if (now >= sheet.ms) finish();
        else frame = requestAnimationFrame(step);
      };
      // The review build's handle (the painting has one too): the writing held at a given moment, for its frames.
      if (process.env.NEXT_PUBLIC_INK_QA === '1')
        (window as unknown as { __written?: unknown }).__written = {
          ms: sheet.ms,
          seek(ms: number) {
            cancelAnimationFrame(frame);
            for (const type of inputs) removeEventListener(type, onInput, true);
            removeEventListener('scroll', onScroll, true);
            m.clearRect(0, 0, W, H);
            p.clearRect(0, 0, W, H);
            for (const s of strokes) s.at = 0;
            reach(ms);
          },
        };
      frame = requestAnimationFrame(step);
    };

    if (TRAVELLING.test(root.className)) waits.observe(root, { attributes: true, attributeFilter: ['class'] });
    begin();
    return () => {
      end();
      canvas?.remove();
    };
  }, [narrow, wide]);

  return (
    <div className="written" data-piece={piece} ref={box}>
      <picture>
        {narrow ? <source media={NARROW} srcSet={narrow.src} width={narrow.width} height={narrow.height} /> : null}
        {/* (artwork cut ahead, in its own sizes: the plain element; asked for once the page is laid out, after the
            painting, since nothing of it shows before the brush does. With no script it comes with the page) */}
        <img
          className="written__art"
          src={wide.src}
          srcSet={wide.srcSet}
          sizes="(min-width: 62rem) min(86vw, 77.5rem), 90vw"
          width={wide.width}
          height={wide.height}
          alt={alt}
          decoding="async"
          loading="lazy"
        />
      </picture>
    </div>
  );
}
