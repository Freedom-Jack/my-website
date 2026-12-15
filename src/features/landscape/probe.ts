'use client';

import { probeCanvas, type Painter } from './gpu';
export { softwareRenderer } from './gpu';

/**
 * The live probe: on every device the painting is a pre-cut still first (components/layout/BandStill). Every "should the
 * painting run" check runs before the engine is imported, so a page that will not paint fetches 0 engine bytes:
 *   1. reduced motion, or "Still the landscape" (features/chrome/still): the still is the quiet form;
 *   2. Save-Data: the visitor asked for less, the still is enough;
 *   3. a WebGL2 context that the browser does not flag as a major performance caveat (a software rasteriser, a
 *      blocklisted GPU) and whose renderer is not named as software (headless Chrome's SwiftShader carries no caveat):
 *      without one the still stays (Canvas2D remains the engine's fallback for a context lost later);
 *   4. the cadence: 1.5 s of requestAnimationFrame deltas with the main thread idle, none over 20 ms (one retry).
 * Only then is the engine's module asked for (Landscape.tsx). Once live, two rAF deltas over 20 ms inside a rolling
 * second (watchFrames) hand the page back to the still and pause the painting; frames during the painting's own
 * motion (a pan, an arrival, a sweep) count at 33 ms, and none while the engine is pending for another reason.
 *
 * The result is one attribute on <html>, `data-live`, which layout.css reads to show or fade each page's still:
 *   (none)     server-rendered, or JS still deciding: the still stands;
 *   probing    the checks are running: the still stands;
 *   on         the painting may show: the strip's still fades out once the engine's first frame lands under it
 *              (the engine marks the strip's box `data-live` at that present);
 *   still      no live painting here: the still stands.
 * On Direct3D 11, "on" means a GPU fence confirmed the live wash on the
 * active base picture. This path keeps the picture throughout. The large
 * static SCENE program can take minutes to link here, and even a linked
 * program can exhaust the adapter on the first frame.
 * Nothing here touches the words.
 */

type LiveState = 'probing' | 'on' | 'still';

export const setLive = (s: LiveState) => document.documentElement.setAttribute('data-live', s);

interface Connection extends EventTarget {
  saveData?: boolean;
  effectiveType?: string;
}
export const connection = () => (navigator as Navigator & { connection?: Connection }).connection;
export const spareTransfers = () => saveData() || !!connection()?.effectiveType?.includes('2g');

/** Save-Data: the visitor asked for less; the still is enough. */
export function saveData(): boolean {
  return !!connection()?.saveData;
}

/** Reduced motion, or "Still the landscape" (html.is-still, set by the boot script before first paint). */
export const quietNow = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('is-still');

/**
 * Can this browser paint the landscape with a hardware GPU? A WebGL2 context asked for with
 * `failIfMajorPerformanceCaveat` (null on a software rasteriser or a blocklisted GPU) whose renderer is not named as
 * software (softwareRenderer). Otherwise the still stays and the engine's chunk is never fetched. The probe context is
 * lost at once so the engine's own context is the only one kept.
 */
export function painter(): Painter {
  try {
    return probeCanvas(document.createElement('canvas')) ?? null;
  } catch {
    return null;
  }
}

/** Driver setup can wait synchronously for the GPU even inside an idle callback.
 * An unavailable worker or offscreen context leaves the ordinary canvas check to the caller. */
export async function workerPainter(signal: AbortSignal): Promise<Painter | undefined> {
  if (signal.aborted || typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') return;
  let worker: Worker;
  try {
    worker = new Worker(new URL('./gpu.worker.ts', import.meta.url), { type: 'module', name: 'ink-probe' });
  } catch {
    return;
  }
  return new Promise<Painter | undefined>((resolve) => {
    const stop = () => finish();
    const timer = setTimeout(stop, 2000);
    function finish(mode?: Painter) {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
      worker.terminate();
      resolve(mode);
    }
    signal.addEventListener('abort', stop, { once: true });
    worker.onmessage = ({ data }) => finish(data === 'wash' || data === 'plates' || data === null ? data : undefined);
    worker.onmessageerror = stop;
    worker.onerror = (error) => {
      error.preventDefault();
      stop();
    };
  });
}

/** Resolves once the document is visible (a tab opened in the background measures nothing until it is looked at). */
function whenVisible(): Promise<void> {
  return new Promise((resolve) => {
    if (document.visibilityState !== 'hidden') return resolve();
    const on = () => {
      if (document.visibilityState === 'hidden') return;
      document.removeEventListener('visibilitychange', on);
      resolve();
    };
    document.addEventListener('visibilitychange', on);
  });
}

/** The frame limit (ms) of a settled painting: a frame over it is a slow one (a slow place to read). */
const LIMIT = 20;
/** The cadence's length (ms). */
const CADENCE_MS = 1500;
/** The watch: two slow frames inside this rolling window (ms) hand the page back to its still... */
const SPAN = 1000;
/** ...and it sleeps once the visitor has given no input for this long (ms; the engine's own loop sleeps on the same
 *  rule). */
const IDLE = 45000;

/**
 * CADENCE_MS of requestAnimationFrame deltas: true when no frame (after the first two) is over LIMIT ms. Resolves
 * early with false on the first bad frame, so a struggling phone is answered at once; a hidden document waits to be
 * seen.
 */
export async function cadence(): Promise<boolean> {
  await whenVisible();
  return new Promise((resolve) => {
    const start = performance.now();
    let last = start;
    let n = 0;
    const step = (t: number) => {
      const d = t - last;
      last = t;
      n++;
      if (document.visibilityState === 'hidden') return resolve(false);
      if (n > 2 && d > LIMIT) return resolve(false);
      if (t - start >= CADENCE_MS) return resolve(true);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/**
 * The frame limit for the engine's current state: 0 while the engine is pending for a reason other than its own
 * motion (a scene or a layer on its way: there are no engine frames then, so none are counted); 33 ms during the
 * painting's own motion (a pan, an arrival, a sweep: a phone that janks only during pans is handed back to its still
 * too); 20 ms once settled (a slow place to read). Only frames over 20 ms need the engine's stats().
 */
export function limitFor(
  s: { panning?: boolean; arriving?: boolean; sweeping?: boolean; pending?: boolean } | null | undefined,
): number {
  if (!s) return 20;
  if (s.panning || s.arriving || s.sweeping) return 33;
  if (s.pending) return 0;
  return 20;
}

/**
 * While live: two rAF deltas over the limit inside a rolling SPAN ms call `onSlow` once and stop. The limit is LIMIT
 * ms (a slow place to read), or what `limitFor()` answers for this frame: 33 while the engine is in its own motion (a
 * pan, an arrival, a sweep), 0 while it is pending for another reason (no engine frames then: not counted). The
 * loop runs only while the visitor is active (an input within IDLE ms) and the document is visible, so an idle page
 * costs no frames. `onSlow(motion)` says whether one of the two frames was a motion frame. Returns the stop function.
 */
export function watchFrames(
  onSlow: (motion: boolean) => void,
  { limitFor }: { limitFor?: () => number } = {},
): () => void {
  let raf = 0;
  let last = 0;
  let lastInput = performance.now();
  let stopped = false;
  const slow: { t: number; motion: boolean }[] = [];
  const step = (t: number) => {
    raf = 0;
    if (stopped) return;
    if (document.visibilityState === 'hidden' || t - lastInput > IDLE) {
      last = 0;
      return; // (asleep: the next input wakes it)
    }
    if (last) {
      const d = t - last;
      // The shortest active limit is 20 ms. Avoid building the engine's full stats snapshot on a normal frame.
      const lim = d > LIMIT && limitFor ? limitFor() : LIMIT;
      if (lim > 0 && d > lim) {
        slow.push({ t, motion: lim !== LIMIT });
        while (slow.length && t - slow[0]!.t > SPAN) slow.shift();
        if (slow.length >= 2) {
          const motion = slow.some((s) => s.motion);
          stop();
          onSlow(motion);
          return;
        }
      }
    }
    last = t;
    raf = requestAnimationFrame(step);
  };
  const wake = () => {
    lastInput = performance.now();
    if (!stopped && !raf && document.visibilityState !== 'hidden') {
      last = 0; // (the first delta after a sleep is not a frame)
      raf = requestAnimationFrame(step);
    }
  };
  const opts = { passive: true } as const;
  const events = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
  for (const e of events) addEventListener(e, wake, opts);
  document.addEventListener('visibilitychange', wake);
  function stop() {
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    for (const e of events) removeEventListener(e, wake);
    document.removeEventListener('visibilitychange', wake);
  }
  wake();
  return stop;
}
