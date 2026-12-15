'use client';

import { useEffect, useRef } from 'react';
import { isStill } from '@/features/chrome/still';
import { warmFlight } from '@/features/navigation/flight';
import { warmFigureSource } from './engine/figure-source';
import type { PlateStage } from './plates/sink';
import {
  cadence,
  connection,
  painter,
  limitFor as limitForState,
  quietNow,
  saveData,
  setLive,
  watchFrames,
  workerPainter,
} from './probe';
import { canPan, landscape } from './store';
import { currentMain, placeOf, targetsOf } from './targets';
import type { EngineModule, LandscapeHandle } from './types';

/**
 * The live painting: the engine's canvas and its plates, inside the band (components/layout/Band), persistent across
 * pages. Decorative.
 *
 * Every device opens on the band's still (the same stage, cut ahead), so the first screen is complete before any
 * script. The engine itself is for wide screens with a hardware GPU: it is asked for only at 1200 px and up and only
 * after the probe (./probe.ts), so a phone, a tablet and a page that will not paint fetch 0 engine bytes and run no
 * frame; there the still is the painting. A live stage shares the opening frame with the still.
 * The band and the veil control the reading transition for both. A window narrowed under 1200 px
 * rests the engine. On Direct3D 11 we keep that exact cut and draw a single
 * transparent live detail pass into the active still. The same handscroll
 * then owns travel, with neither a second full-size scene nor a GPU readback.
 * Widened again, the active painter resumes. Strict-Mode safe: mountLandscape() replaces any earlier mount.
 */
const afterFirstPaint = () =>
  new Promise<void>((resolve) => {
    if (document.visibilityState === 'hidden') resolve();
    else requestAnimationFrame(() => setTimeout(resolve, 0));
  });
/** The browser's next idle moment, at the latest after `timeout` ms (at once where requestIdleCallback is missing). */
const whenIdle = (timeout: number) =>
  new Promise<void>((resolve) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout });
    else setTimeout(resolve, 0);
  });
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const QA = process.env.NEXT_PUBLIC_INK_QA === '1';
/** QA builds only: `window.__inkLive = true` (an init script) skips the probe and mounts regardless (the tools that
 *  cut the stills run it so). */
const qaForced = () => QA && (window as unknown as { __inkLive?: boolean }).__inkLive === true;
/** The stage's width class (engine/compose.ts widthClass: 1200 px, as px). */
const WIDE = '(min-width: 1200px)';

export function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null);
  const platesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const html = document.documentElement;
    if (!canvas) return;
    let dead = false;
    let started = false;
    let probe: AbortController | undefined;
    let checked: ReturnType<typeof painter> | undefined;
    let handle: LandscapeHandle | null = null;
    let stopWatch: (() => void) | null = null;
    let plates: PlateStage | null = null;
    let wash: ReturnType<typeof import('./wash').mountWash> | null = null;
    const wide = matchMedia(WIDE);
    // QA builds only: the probe's marks (why the still stands)
    const mark = (name: string) => {
      if (QA) performance.mark(`ink:${name}`);
    };
    /** No painting will come: the still is the page's painting. */
    const stillHere = (why: string) => {
      mark(`still:${why}`);
      setLive('still');
      html.classList.add('no-landscape');
      landscape.set(null);
    };
    const resting = () => !wide.matches || quietNow() || saveData();
    const clearWash = () => {
      wash?.destroy();
      wash = null;
      if (QA) delete (window as unknown as { __inkWash?: unknown }).__inkWash;
      delete html.dataset.painter;
    };
    const updateWash = () => {
      if (!wash) return;
      const paused = resting();
      if (wash.stats().active !== paused) return;
      wash.setPaused(paused);
      setLive(paused ? 'still' : 'probing');
    };
    const boot = async () => {
      if (started || dead) return;
      started = true;
      try {
        setLive('probing');
        const forced = qaForced();
        // The window or motion preference can change during the probe, download or idle wait.
        const eligible = () => {
          if (dead) return false;
          if (wide.matches && (forced || (!quietNow() && !saveData()))) return true;
          started = false;
          stillHere(!wide.matches ? 'narrow' : quietNow() ? 'quiet' : 'save-data');
          return false;
        };
        if (!eligible()) return;
        // the engine's module is asked for after the first paint and an idle moment: never on the words' critical path
        await afterFirstPaint();
        await whenIdle(1500);
        if (!eligible()) return;
        if (!forced && checked === undefined) {
          probe = new AbortController();
          checked = await workerPainter(probe.signal);
          probe = undefined;
          if (!eligible()) return;
          if (checked === undefined) checked = painter();
        }
        const mode = forced ? 'plates' : checked;
        if (!mode) return stillHere('gpu');
        mark('gpu:ok');
        // the cadence: 1.5 s of frames with nothing else due (one retry: a one-off hiccup is not a slow machine)
        if (!forced) {
          let ok = await cadence();
          if (!ok && !dead) {
            mark('probe:retry');
            await wait(1000);
            if (!eligible()) return;
            ok = await cadence();
          }
          if (!eligible()) return;
          if (!ok) return stillHere('cadence');
        }
        if (mode === 'wash') {
          const { mountWash } = await import('./wash');
          if (!eligible()) return;
          const box = canvas.closest<HTMLElement>('.band__clip');
          if (!box) return stillHere('clip');
          html.classList.remove('no-landscape');
          html.dataset.painter = 'wash';
          wash = mountWash(
            box,
            () => {
              if (dead || resting()) return;
              setLive('on');
            },
            () => {
              if (dead) return;
              clearWash();
              stillHere('lost');
            },
          );
          if (QA) Object.assign(window, { __inkWash: wash });
          if (document.visibilityState === 'visible') warmFlight();
          return;
        }
        // the figure worker is spawned with the engine's request, so its chunk downloads beside the engine's
        warmFigureSource();
        const [mod, sink]: [EngineModule, typeof import('./plates/sink')] = await Promise.all([
          import('./engine'),
          import('./plates/sink'),
        ]);
        if (dead) return;
        await whenIdle(500);
        if (dead) return;
        plates ??= platesRef.current ? sink.createPlateStage(platesRef.current) : null;
        // the mount is a task of its own, at an idle moment and after a rendered frame, so its reads of the page's
        // boxes find the layout clean
        await whenIdle(500);
        await afterFirstPaint();
        if (!eligible()) return;
        // A page that opened narrow kept the canvas at display:none. Measure it at its actual size.
        html.classList.remove('no-landscape');
        const main = currentMain();
        const place = main ? placeOf(main) : null;
        // the band's still is the first screen's painting: the engine's first frame waits for the page's figures and
        // lands finished over it (no bloom: the still is already the settled painting)
        const still = !!document.querySelector('.band__still img');
        handle = mod.mountLandscape(canvas, {
          stretch: place?.stretch ?? 0,
          distance: place?.distance ?? 'level',
          presence: place?.presence ?? 1,
          palette: 'misted',
          ...(main ? targetsOf(main) : {}),
          plates,
          still: isStill(),
          arrival: still ? 'none' : 'bloom',
          firstFrame: still ? 'complete' : 'now',
        });
        // The QA software renderer draws only the anchor window. The live hardware stage extends its
        // framing over the whole canvas, even when a shallow window uses a smaller scale.
        const windowOnly = handle.mode !== 'webgl' || !!handle.stats().software;
        html.classList.toggle('ink-window', windowOnly);
        // The camera is pinned by the band. A software window needs no separate front-layer drift.
        if (windowOnly && main) handle.rebind(targetsOf(main));
        html.classList.toggle('no-landscape', handle.mode === 'static');
        landscape.set(handle);
        if (QA)
          Object.assign(window as unknown as { __ink?: LandscapeHandle; __inkEngine?: EngineModule }, {
            __ink: handle,
            __inkEngine: mod,
          });
        if (handle.mode !== 'webgl' && !forced) {
          // no WebGL after all (a context refused at the mount): the still is the painting
          if (handle.mode === 'canvas2d') handle.pause();
          return stillHere('context');
        }
        setLive('on');
        // A cold driver can link long after the engine's first ten seconds of polling. Keep the usual strip
        // ready for navigation, and wake the non-blocking poll at intervals while the first frame is missing.
        // Narrowing, hiding or unmounting the page puts this to rest. The engine also wakes on input and return.
        if (handle.mode === 'webgl' && !canPan(handle)) {
          const h = handle;
          await wait(1500);
          if (dead) return;
          if (!canPan(h) && document.visibilityState === 'visible' && !quietNow() && !saveData()) warmFlight();
          for (let retry = 0; retry < 12 && !canPan(h); retry++) {
            await wait(15_000);
            if (dead) return;
            if (canPan(h) || h.mode !== 'webgl') break;
            if (wide.matches && document.visibilityState === 'visible') h.refresh();
          }
        }
        // live: two slow frames inside a rolling second hand the page back to its still (the engine rests). The watch
        // starts once the first frame has landed and settled; none while the plates show (the reading state draws
        // nothing per frame, so a slow frame there is not the painting's).
        if (!forced) {
          const h = handle;
          const limitFor = () => {
            try {
              return limitForState(h.stats());
            } catch {
              return 20;
            }
          };
          const busy = () => limitFor() !== 20;
          void (async () => {
            const t0 = performance.now();
            while (!dead && busy() && performance.now() - t0 < 8000) await wait(200);
            await wait(1000);
            if (dead) return;
            if ((h.stats() as { plates?: { on?: boolean } }).plates?.on) return;
            stopWatch = watchFrames(
              () => {
                handle?.pause();
                stillHere('slow');
              },
              { limitFor },
            );
          })();
        }
      } catch (err) {
        if (dead) return;
        clearWash();
        console.warn('landscape unavailable', err);
        html.classList.add('no-landscape');
        setLive('still');
        landscape.set(null);
      }
    };
    void boot();
    // "Still the landscape" switched off later on a page that opened still: the painting may come now (the same probe)
    const onStill = (e: Event) => {
      if (wash) return updateWash();
      if (!(e as CustomEvent<{ on: boolean }>).detail?.on && !started) void boot();
    };
    document.addEventListener('ink:still', onStill);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => {
      if (wash) return updateWash();
      if (!motion.matches && !started) void boot();
    };
    motion.addEventListener('change', onMotion);
    // the window crosses 1200 px: under it the engine rests and the still is the painting; over it the engine comes
    // (or comes back)
    const onWide = () => {
      if (dead) return;
      if (wash) return updateWash();
      if (!wide.matches || saveData()) {
        if (handle && handle.mode === 'webgl') {
          handle.pause();
          html.classList.add('no-landscape');
          setLive('still');
          landscape.set(null);
        }
        return;
      }
      if (handle && handle.mode === 'webgl') {
        html.classList.remove('no-landscape');
        landscape.set(handle);
        // The still can have visited several pages while the engine slept. Point the resting camera
        // at the current page and its new strip before letting it draw again.
        handle.refresh();
        const main = currentMain();
        if (main) {
          const { stretch, distance, presence } = placeOf(main);
          void handle.panTo(stretch, { duration: 0, distance, presence });
          handle.rebind(targetsOf(main));
        }
        handle.setStill(isStill());
        handle.resume();
        setLive('on');
      } else if (!started) void boot();
    };
    const net = connection();
    let saving = saveData();
    const onConnection = () => {
      if (saving === saveData()) return;
      saving = saveData();
      onWide();
    };
    net?.addEventListener?.('change', onConnection);
    wide.addEventListener('change', onWide);
    return () => {
      dead = true;
      probe?.abort();
      stopWatch?.();
      net?.removeEventListener?.('change', onConnection);
      document.removeEventListener('ink:still', onStill);
      motion.removeEventListener('change', onMotion);
      wide.removeEventListener('change', onWide);
      clearWash();
      handle?.destroy();
      plates?.destroy();
      plates = null;
      landscape.reset();
      html.classList.remove('no-landscape', 'ink-window');
      html.removeAttribute('data-live');
    };
  }, []);

  return (
    <>
      {/* THE PLATES in two leaves: what lies behind the place (the sky, the light, the far ranges) and the place itself
          with everything in front of it. The wrapper has no box of its own (display: contents). */}
      <div ref={platesRef} className="plates">
        <div className="plates__back">
          <canvas data-plate="1" />
        </div>
        <div className="plates__fore">
          <div className="plates__front">
            <div className="plates__in">
              <canvas data-plate="2" />
              <canvas data-plate="3" />
            </div>
          </div>
          <canvas data-plate="4" />
          <canvas data-plate="5" />
        </div>
      </div>
      <canvas ref={ref} className="landscape" />
    </>
  );
}
