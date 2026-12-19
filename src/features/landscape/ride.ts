import { quiet } from '@/features/chrome/still';

/**
 * THE RIDE: a page may look a little further along its own place than the place's own view, and go there and back
 * while it is on show (Work: each open project has its own view of the town, features/projects).
 *
 * Nothing is painted for it. The stage is painted wider than the window on every device (the stills are cut wider,
 * the live layers are wider still), so the ride only slides what is already there: the painted layers inside the
 * band's clip move west by one length (styles/band.css --ride), the same for the still, the live layers, the
 * engine's canvas and the travelling strip. The band itself, its mist and the page's paper stay where they are,
 * and so does everything the navigation does with the band: a pull or a pressed name takes the painting from
 * whatever view is open.
 *
 * The page gives a share of its reach, 0 (the place's own view) to 1 (and a little over, under a hand). How long
 * the reach is in this window is the stylesheet's (--ride-reach: none where nothing may move, so the painting then
 * stays where the page puts it whatever is asked here). The navigation says how much of the view is kept while the
 * painting leaves for another place (--ride-keep): all of it under the hand, less and less on the way there, so
 * the painting arrives on the next place's own view and never has to come back to it.
 */
const band = () => (typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('.band'));

/** A view that goes somewhere by itself takes this long (ms). */
const EASE_MS = 360;

let at = 0; // (the share laid now)
let kept = 1; // (how much of it the navigation keeps on show)
let run: { from: number; to: number; began: number } | null = null;
let raf = 0;

function lay(share: number) {
  at = share;
  const el = band();
  if (!el) return;
  if (share > 0.00005) el.style.setProperty('--ride-at', share.toFixed(4));
  else el.style.removeProperty('--ride-at');
}

function step(now: number) {
  raf = 0;
  if (!run) return;
  run.began ||= now;
  const p = Math.min(1, (now - run.began) / EASE_MS);
  lay(run.from + (run.to - run.from) * (1 - (1 - p) ** 3));
  if (p < 1) raf = requestAnimationFrame(step);
  else run = null;
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  run = null;
}

/** The view is at `share` of the reach now: called once a frame while a stroke or a hand moves it. */
export function rideTo(share: number) {
  stop();
  lay(share);
}

/** The view goes to `share` by itself: a page that opens on a view of its own, and a page that leaves. A few
 *  frames, then nothing runs. Where nothing of it is on show (motion off, or the painting already gone to
 *  another place in the hand), it is simply there. */
export function easeRide(share: number) {
  if (quiet() || Math.abs(share - at) * kept < 0.0005) return rideTo(share);
  run = { from: at, to: share, began: 0 };
  raf ||= requestAnimationFrame(step);
}

/** How much of the open view stays on show, 1 (all of it) to 0: the navigation's, as the painting leaves for
 *  another place and comes back to this one. */
export function keepRide(keep: number) {
  const k = Math.min(1, Math.max(0, keep));
  if (k === kept) return;
  kept = k;
  const el = band();
  if (!el) return;
  if (k < 0.99995) el.style.setProperty('--ride-keep', k.toFixed(4));
  else el.style.removeProperty('--ride-keep');
}
