'use client';

import { useEffect, useRef } from 'react';
import { keepPiece } from '@/features/navigation/titles';
import { SWEPT } from './piece';

/**
 * HOME'S SWEEP: one wet brush flies across the room under the painting, left to right in one breath, and the
 * wash blooms behind it; then a still.
 *
 * In the page it is a picture of the settled piece (so with no script, with motion reduced or the landscape
 * stilled it stands from the first paint). Where things may move, the picture waits unseen and a canvas takes its
 * place: for every point of the picture a small field says when the brush passed the place its ink came from and
 * how long the water took to carry it there, and one fragment shader shows each point from that moment on, wet and
 * dark at first, paling as it dries. Nothing is simulated in the page: the water's way through the paper is worked
 * out when the artwork is cut (a tool kept outside the repository), and the page only plays it.
 *
 * It begins once the painting rests, any input finishes it at once, and when it has dried the picture stands and
 * the canvas is gone: nothing runs.
 */
const TRAVELLING = /\bis-(titling|title-fade|pulling|lifting)\b/;
const quiet = () =>
  document.documentElement.classList.contains('is-still') || matchMedia('(prefers-reduced-motion: reduce)').matches;

const VERTEX = `
attribute vec2 p;
varying vec2 at;
void main() {
  at = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;
// (kept in step by hand with the cutting tool's own copy of it, which draws the frames the artwork is judged by)
const FRAGMENT = `
precision mediump float;
uniform sampler2D art;
uniform sampler2D field;
uniform float now;
uniform vec4 clock; // ms: the tip's pass, the water's time, the track's drying, the wash's drying
varying vec2 at;
void main() {
  vec4 ink = texture2D(art, at);
  vec2 f = texture2D(field, at).rg;
  float age = now - (f.r * clock.x + f.g * clock.y);
  if (age <= 0.0 || ink.a <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  float wash = smoothstep(0.0, 0.03, f.g); // 0 on the brush's own track, 1 out in the wash
  // the brush's own track is there as it passes (its front never a pale stub, however fast it runs); the water's
  // front comes softly
  float on = smoothstep(0.0, mix(6.0, 140.0, wash), age);
  float wet = 1.0 - clamp(age / mix(clock.z, clock.w, wash), 0.0, 1.0);
  wet *= wet; // wet ink is darker, and pales as it dries
  float tip = exp(-age / 70.0) * (1.0 - wash); // the brush's tip: the wet dark point at the front
  float gain = on * (1.0 + mix(0.3, 0.2, wash) * wet + 0.35 * tip);
  float dark = 1.0 - mix(0.22, 0.06, wash) * wet - 0.12 * tip;
  float a = clamp(ink.a * gain, 0.0, 1.0);
  gl_FragColor = vec4(ink.rgb / ink.a * dark * a, a);
}`;

export function Swept({ alt }: { alt: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const img = el?.querySelector('img');
    if (!el || !img) return;
    const root = document.documentElement;
    // (where the piece stands is kept for the travel away from Home, which can begin once this page is gone)
    keepPiece();
    let canvas: HTMLCanvasElement | null = null;
    let gl: WebGLRenderingContext | null = null;
    const stand = () => {
      el.dataset.state = 'done';
      canvas?.remove();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas = gl = null;
      keepPiece();
    };
    // (nothing may move; or the script came so late that the picture already stands: it is not taken away again)
    if (quiet() || typeof img.decode !== 'function' || getComputedStyle(img).opacity !== '0') return stand();

    el.dataset.state = 'writing';
    let frame = 0;
    let over = false;
    const waits = new MutationObserver(() => begin());
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    const end = () => {
      over = true;
      cancelAnimationFrame(frame);
      waits.disconnect();
      for (const type of inputs) removeEventListener(type, finish, true);
      removeEventListener('scroll', onScroll, true);
      removeEventListener('resize', finish);
      document.removeEventListener('ink:still', finish);
    };
    const finish = () => {
      if (over) return;
      end();
      stand();
    };
    // (a page put back at its top as it arrives is not a reader's doing: only a scroll away from the top is)
    const onScroll = () => {
      if (scrollY > 0) finish();
    };
    for (const type of inputs) addEventListener(type, finish, { capture: true, passive: true });
    addEventListener('scroll', onScroll, { capture: true, passive: true });
    addEventListener('resize', finish);
    document.addEventListener('ink:still', finish);

    let begun = false;
    const begin = () => {
      if (begun || over || TRAVELLING.test(root.className)) return;
      begun = true;
      waits.disconnect();
      const field = new Image();
      field.src = SWEPT.field;
      Promise.all([field.decode(), img.decode()]).then(
        () => !over && play(field),
        () => finish(),
      );
    };

    const play = (field: HTMLImageElement) => {
      const b = img.getBoundingClientRect();
      const dpr = Math.min(2, devicePixelRatio || 1);
      const page = document.createElement('canvas');
      page.width = Math.max(1, Math.round(b.width * dpr));
      page.height = Math.max(1, Math.round(b.height * dpr));
      page.setAttribute('aria-hidden', 'true');
      const g = page.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false });
      if (!g) return finish();
      const shader = (type: number, source: string) => {
        const s = g.createShader(type)!;
        g.shaderSource(s, source);
        g.compileShader(s);
        return s;
      };
      const program = g.createProgram()!;
      g.attachShader(program, shader(g.VERTEX_SHADER, VERTEX));
      g.attachShader(program, shader(g.FRAGMENT_SHADER, FRAGMENT));
      g.linkProgram(program);
      if (!g.getProgramParameter(program, g.LINK_STATUS)) return finish();
      g.useProgram(program);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      const p = g.getAttribLocation(program, 'p');
      g.enableVertexAttribArray(p);
      g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0);
      const texture = (unit: number, name: string, source: HTMLImageElement, picture: boolean) => {
        g.activeTexture(g.TEXTURE0 + unit);
        g.bindTexture(g.TEXTURE_2D, g.createTexture());
        // (the picture's edges are sampled as ink already laid; the field's numbers come as they were cut)
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, picture);
        g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, picture ? g.BROWSER_DEFAULT_WEBGL : g.NONE);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, source);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        g.uniform1i(g.getUniformLocation(program, name), unit);
      };
      texture(0, 'art', img, true);
      texture(1, 'field', field, false);
      g.uniform4f(g.getUniformLocation(program, 'clock'), SWEPT.tip, SWEPT.tau, SWEPT.dry, SWEPT.dryWash);
      const now = g.getUniformLocation(program, 'now');
      g.viewport(0, 0, page.width, page.height);
      g.clearColor(0, 0, 0, 0);
      const draw = (ms: number) => {
        g.uniform1f(now, ms);
        g.clear(g.COLOR_BUFFER_BIT);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      };
      draw(0);
      canvas = page;
      gl = g;
      el.append(page);

      let t0 = 0;
      const step = (t: number) => {
        if (over) return;
        t0 ||= t;
        const ms = t - t0;
        if (ms >= SWEPT.ms) return finish();
        draw(ms);
        frame = requestAnimationFrame(step);
      };
      // The review build's handle (the painting has one too): the sweep held at a given moment, for its frames.
      if (process.env.NEXT_PUBLIC_INK_QA === '1')
        (window as unknown as { __written?: unknown }).__written = {
          ms: SWEPT.ms,
          seek(ms: number) {
            cancelAnimationFrame(frame);
            for (const type of inputs) removeEventListener(type, finish, true);
            removeEventListener('scroll', onScroll, true);
            draw(ms);
          },
        };
      frame = requestAnimationFrame(step);
    };

    if (TRAVELLING.test(root.className)) waits.observe(root, { attributes: true, attributeFilter: ['class'] });
    begin();
    return () => {
      end();
      canvas?.remove();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  const { box: row, sheet } = SWEPT;
  return (
    <div
      className="written"
      data-piece="sweep"
      ref={box}
      style={
        {
          '--swept-row': `${row.w} / ${row.h}`,
          '--swept-x': `${((-100 * sheet.x) / row.w).toFixed(3)}%`,
          '--swept-y': `${((-100 * sheet.y) / row.h).toFixed(3)}%`,
          '--swept-w': `${((100 * sheet.w) / row.w).toFixed(3)}%`,
          '--swept-h': `${((100 * sheet.h) / row.h).toFixed(3)}%`,
        } as React.CSSProperties
      }
    >
      {/* (artwork cut ahead, in its own sizes: the plain element; asked for once the page is laid out, after the
          painting, since nothing of it shows before the brush does. With no script it comes with the page) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- artwork cut ahead, in its own sizes */}
      <img
        className="written__art"
        src={SWEPT.src}
        srcSet={SWEPT.srcSet}
        sizes="(min-width: 62rem) min(94.4vw, 85rem), 99vw"
        width={sheet.w}
        height={sheet.h}
        alt={alt}
        decoding="async"
        loading="lazy"
      />
    </div>
  );
}
