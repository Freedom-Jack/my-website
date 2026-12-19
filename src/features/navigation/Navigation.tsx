'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { normPath, type Place, PLACES, placeForPath, SCROLL_MAP } from '@/features/landscape/places';
import { connection, spareTransfers } from '@/features/landscape/probe';
import { canPan, landscape } from '@/features/landscape/store';
import { currentMain, placeOf, targetsOf } from '@/features/landscape/targets';
import { afterFirstScreen } from '@/features/chrome/first-screen';
import { quiet } from '@/features/chrome/still';
import { bindReadingMotion, liftBand } from './band';
import { cancelFlight, coverFlight, flightSpan, fly, inFlight, skipsPlace, warmFlight } from './flight';
import { cutMark, travelMark } from './mark';
import { bindPull, cameraRule, type Pull, warmCamera } from './pull';
import { arriveTitles, cutTitles, fadeTitles, travelTitles } from './titles';
import { cut, travel } from './transition';

/** The header's names and the painting itself change page: a pressed name travels there, and a hand on the
 * painting pulls the scroll to another place (./pull.ts). Text waits intact for Next's swap.
 * The painting alone travels, including on Back and Forward. */
const WATCHDOG_MS = 3000;

// Repeated visits to the same page can have different essays open. Keep the router's own state
// intact when a browser needs a key of its own.
const visitKey = (path: string, fresh = false) => {
  const nav = (window as Window & { navigation?: { currentEntry?: { key?: string } } }).navigation;
  if (nav?.currentEntry?.key) return nav.currentEntry.key;
  try {
    if (!fresh && typeof history.state?.inkVisit === 'string') return history.state.inkVisit as string;
    const key = crypto.randomUUID();
    history.replaceState({ ...history.state, inkVisit: key }, '');
    return key;
  } catch {
    return normPath(path);
  }
};

interface Reading {
  top: number;
  open: string[];
  header?: string;
  detail?: string;
  marks?: string[];
  plates?: [string, number][];
}

const disclosures = 'details[id], details[data-reading-key]';
const readingKey = (d: HTMLElement) => d.dataset.readingKey ?? d.id;

// Only public artwork keys, diagram indices, stable disclosures and the header.
// Never read a question, address field or other visitor-supplied value.
const saveReading = (key: string, header?: string) => {
  const active = document.activeElement;
  const main = currentMain();
  if (!main) return;
  const open = Array.from(main.querySelectorAll<HTMLElement>(disclosures)).filter((d) => d.hasAttribute('open'));
  const reading: Reading = {
    top: Math.round(scrollY),
    open: open.map(readingKey),
    marks: Array.from(
      main.querySelectorAll<HTMLElement>('input[data-reading-mark]:checked'),
      (el) => el.dataset.readingMark!,
    ),
    plates: Array.from(main.querySelectorAll<HTMLElement>('[data-reading-plate][data-reading-index]'), (el) => [
      el.dataset.readingPlate!,
      Number(el.dataset.readingIndex),
    ]),
    header: header ?? active?.closest<HTMLAnchorElement>('.site-nav a[href]')?.pathname,
    detail: open.find((d) => d.contains(active))?.id,
  };
  try {
    sessionStorage.setItem(`ink:reading:${key}`, JSON.stringify(reading));
  } catch {
    /* private mode: nothing remembered */
  }
};

function restoreReading(main: HTMLElement, key: string): Reading | null {
  try {
    const saved = sessionStorage.getItem(`ink:reading:${key}`);
    if (!saved) return null;
    const reading: Reading = JSON.parse(saved);
    if (!Number.isFinite(reading.top) || !Array.isArray(reading.open)) return null;
    // Open the article before the browser clamps the old scroll position to a shorter document.
    for (const d of main.querySelectorAll<HTMLDetailsElement>(disclosures)) {
      const show = reading.open.includes(readingKey(d));
      if (show && !d.open && d.dataset.readingKey) d.dataset.restore = '';
      d.open = show;
    }
    for (const radio of main.querySelectorAll<HTMLInputElement>('input[data-reading-mark]')) {
      if (reading.marks?.includes(radio.dataset.readingMark!)) radio.checked = true;
    }
    for (const plate of main.querySelectorAll<HTMLElement>('[data-reading-plate]')) {
      const saved = reading.plates?.find(([key]) => key === plate.dataset.readingPlate);
      if (saved) plate.dispatchEvent(new CustomEvent('ink:restore-plate', { detail: saved[1] }));
    }
    return reading;
  } catch {
    return null;
  }
}

function restoreFocus(main: HTMLElement, reading: Reading) {
  const header = Array.from(document.querySelectorAll<HTMLAnchorElement>('.site-nav a[href]'));
  const link = header.find((a) => a.pathname === reading.header);
  const detail = reading.detail && document.getElementById(reading.detail);
  const summary = detail && main.contains(detail) ? detail.querySelector('summary') : null;
  const focus = link ?? summary ?? (reading.top ? header.find((a) => a.hasAttribute('aria-current')) : null);
  if (focus) focus.focus({ preventScroll: true });
  else focusTitle(main, null);
}

/** Is this one of the six places on the scroll (never a case, a note or the 404)? Its page opens on its name. */
const onScroll = (page: string | undefined) => SCROLL_MAP.some((p) => p.still === page);

/** The names go with the live camera between two neighbours: its own way (cubic-out, as the engine pans), sampled. */
function panTitles(from: number, to: number, ms: number, arrived = false) {
  const rule = cameraRule();
  if (!rule) return;
  const a = rule.leftAt(from);
  const shifts = Array.from({ length: 17 }, (_, k) => {
    const e = 1 - Math.pow(1 - k / 16, 3);
    return (rule.leftAt(from + (to - from) * e) - a) * rule.scale;
  });
  travelTitles(from, to, shifts, { ms, arrived });
}

/** The names go with the strip between two neighbours (./flight.ts: one transform, its own easing). */
function flyTitles(from: Place, to: Place, ms: number, arrived = false) {
  const span = flightSpan(from.page, to.page);
  if (span) travelTitles(from.stretch, to.stretch, [0, span], { ms, easing: 'cubic-bezier(.45, .05, .2, 1)', arrived });
}

interface Pending {
  link: HTMLAnchorElement;
  url: URL;
  dest: Place;
  watchdog: number;
  livePan: boolean;
  /** The hand brought the painting here already (./pull.ts): nothing travels on arrival. */
  pulled?: boolean;
}

function finish(p: Pending | null) {
  if (!p) return;
  clearTimeout(p.watchdog);
  p.link.removeAttribute('aria-busy');
}

function eligible(a: HTMLAnchorElement | null, e: MouseEvent | null): URL | null {
  if (!a || !a.hasAttribute('href')) return null;
  if (e && (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented)) return null;
  const target = a.getAttribute('target');
  if (target && target !== '_self') return null;
  if (a.hasAttribute('download') || a.hasAttribute('type')) return null;
  if ((a.getAttribute('rel') || '').split(/\s+/).includes('external')) return null;
  let url: URL;
  try {
    url = new URL(a.href, location.href);
  } catch {
    return null;
  }
  if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return null;
  if (/\.[a-z0-9]+$/i.test(url.pathname)) return null;
  return url;
}

const anchorOf = (e: Event) =>
  e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('.site-nav a[href]') : null;
const samePage = (url: URL) => normPath(url.pathname) === normPath(location.pathname);
const prepared = new Set<string>();

function prepare(dest: Place) {
  const key = `${dest.stretch}|${dest.distance}|${dest.presence}`;
  const land = landscape.get();
  if (!land || prepared.has(key)) return;
  prepared.add(key);
  setTimeout(() => prepared.delete(key), 30000);
  try {
    void land.prepare(dest.stretch, { distance: dest.distance, presence: dest.presence }).catch(() => {});
  } catch {
    /* never let the painting stop a navigation */
  }
}

/**
 * The new page takes the focus at its title (or at the place a fragment names). Nothing is announced here: Next's
 * own route announcer says the page's title once, and a second voice would say it twice.
 */
function focusTitle(main: HTMLElement, target: Element | null) {
  const el = (target as HTMLElement | null) || main.querySelector<HTMLElement>('h1');
  if (!el) return;
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

function hashTarget(hash: string): Element | null {
  if (!hash || hash.length < 2) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

// A history traversal can set the fragment while its document is still absent.
// Some browsers never recalculate :target once React puts that document back.
function reflectFragment(hash: string) {
  const main = currentMain();
  const previous = main?.querySelector('[data-return-target]');
  const target = hashTarget(hash);
  if (previous && previous !== target) previous.removeAttribute('data-return-target');
  if (target && main?.contains(target) && !target.matches(':target')) target.setAttribute('data-return-target', '');
}

export function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const pending = useRef<Pending | null>(null);
  const shown = useRef<string | null>(null); // the path whose <main> has been bound (Strict Mode re-runs effects)
  const visit = useRef('');
  const lift = useRef<ReturnType<typeof liftBand> | null>(null);
  const pop = useRef<string | null>(null);
  const pull = useRef<Pull | null>(null);

  useLayoutEffect(bindReadingMotion, [pathname]);

  // ------------------------------------------------------------------ leaving: catch the click
  useEffect(() => {
    document.documentElement.classList.add('controls-ready');
    const cancelPending = () => {
      finish(pending.current);
      pending.current = null;
    };
    const navigate = (url: URL, link: HTMLAnchorElement, pulled = false) => {
      cancelPending();
      if (!pulled) pull.current?.cancel();
      pop.current = null;
      const main = currentMain();
      const dest = placeForPath(url.pathname);
      const land = landscape.get();
      const href = url.pathname + url.search + url.hash;
      const adjacent = main && !skipsPlace(placeOf(main).stretch, dest.stretch);
      // A live pan would inherit the engine's old scroll offset. From a reading
      // position use the registered strip, then rebind the live painter on arrival.
      const p: Pending = {
        url,
        link,
        dest,
        watchdog: 0,
        livePan: pulled || (!!adjacent && !quiet() && scrollY === 0 && !inFlight() && canPan(land)),
        pulled,
      };
      pending.current = p;
      saveReading(visit.current, pulled ? undefined : url.pathname);
      if (!spareTransfers()) prepare(dest);
      if (!quiet() && !pulled) {
        const from = main ? placeOf(main).stretch : -1;
        const here = PLACES[(main?.dataset.page as Place['page']) ?? 'home'];
        // (the place's name goes with the painting where both ends are places on the scroll, from a page's top)
        const named = !!main && adjacent && scrollY === 0 && onScroll(main.dataset.page) && onScroll(dest.page);
        if (p.livePan) {
          travel(land, dest);
          // (the header's stroke goes with the painting, in its time)
          travelMark(from, dest.stretch, 600);
          if (named) panTitles(from, dest.stretch, 600);
        } else {
          // Adjacent places travel along the river. More distant ones dissolve directly.
          fly((main?.dataset.page as Place['page']) ?? 'home', dest.page);
          travelMark(from, dest.stretch, adjacent ? 600 : 420);
          if (named && inFlight()) flyTitles(here, dest, 600);
        }
      }
      link.setAttribute('aria-busy', 'true');
      router.push(href, { scroll: false });
      // a page that never arrives: load it the ordinary way
      p.watchdog = window.setTimeout(() => {
        if (pending.current === p) location.assign(href);
      }, WATCHDOG_MS);
    };

    // A native fragment keeps :target, focus and browser scrolling. It can also
    // create a history entry with no router state. Carry the current document's
    // opaque state over so Back from another route restores the right page.
    let fragment: { href: string; state: unknown } | undefined;
    const rememberFragment = () => {
      if (!fragment || fragment.href !== location.href || history.state != null) return;
      const { state } = fragment;
      fragment = undefined;
      try {
        history.replaceState(state, '');
        visit.current = visitKey(location.pathname, true);
      } catch {
        /* The browser may deny history mutations. Leave the native anchor intact. */
      }
    };
    const onFragment = () => {
      rememberFragment();
      reflectFragment(location.hash);
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('main a[href^="#"]') : null;
      if (target) {
        if (eligible(target, e) && history.state && target.href !== location.href)
          fragment = { href: target.href, state: history.state };
        return;
      }
      const a = anchorOf(e);
      const url = eligible(a, e);
      if (!url || !a) return;
      e.preventDefault();
      if (!samePage(url)) {
        navigate(url, a);
        return;
      }
      reflectFragment(url.hash);
      // Clicking back to the current place before the previous navigation commits.
      if (pending.current) {
        cancelPending();
        router.replace(url.pathname + url.search, { scroll: false });
        const land = landscape.get();
        const main = currentMain();
        if (inFlight()) {
          const here = placeForPath(url.pathname).page;
          fly(here, here, { duration: 400 });
        } else if (main && canPan(land)) travel(land, placeOf(main), { back: true });
      } else if (location.search !== url.search || location.hash !== url.hash) {
        router.replace(url.pathname + url.search + url.hash, { scroll: false });
      }
      if (scrollY > 0) scrollTo({ top: 0, behavior: quiet() ? 'instant' : 'smooth' });
    };

    const onIntent = (e: Event) => {
      const link = anchorOf(e);
      const url = eligible(link, null);
      if (!link || !url || samePage(url) || spareTransfers()) return;
      // A touch already commits the route. Only prefetch when hovering or tabbing ahead.
      const hover = e.type === 'pointerover' && (e as PointerEvent).pointerType === 'mouse';
      if (hover || (e.type === 'focusin' && link.matches(':focus-visible'))) router.prefetch(url.pathname + url.search);
      const dest = placeForPath(url.pathname);
      prepare(dest);
      // (the camera's own rule, so the place's name can go with a pressed name's travel)
      if (!quiet() && canPan(landscape.get())) warmCamera();
      if (
        !quiet() &&
        (scrollY > 0 || !canPan(landscape.get()) || skipsPlace(placeForPath(location.pathname).stretch, dest.stretch))
      )
        warmFlight();
    };

    // Back/Forward: popstate fires before the page swaps, so the page being left is still the shown one
    const onPop = () => {
      const to = normPath(location.pathname);
      if (to === shown.current) {
        rememberFragment();
        visit.current = visitKey(to);
        return; // native, same-page fragment
      }
      cancelPending();
      if (visit.current) saveReading(visit.current);
      pop.current = to;
    };
    // A touch gives no warning before its tap. Where the engine does not run (a narrow window, or a wide one the
    // probe has left on the still), the flight's strip is fetched once the page's first screen is done
    // (features/chrome/first-screen) and the browser is idle, so the first page change flies too. Never under
    // reduced motion, Still or Save-Data.
    let idle = 0;
    const warm = () => {
      idle = 0;
      if (spareTransfers() || document.visibilityState !== 'visible') return;
      const still = !matchMedia('(min-width: 1200px)').matches || document.documentElement.dataset.live === 'still';
      if (still && !landscape.get() && !quiet()) warmFlight();
      // Warm the shared painting only. A route's content waits for intent on its header link.
    };
    const whenIdle = () => {
      idle =
        typeof requestIdleCallback === 'function'
          ? requestIdleCallback(warm, { timeout: 4000 })
          : window.setTimeout(warm, 2500);
    };
    const offWarm = afterFirstScreen(whenIdle);

    const net = connection();
    const onNetwork = () => {
      if (spareTransfers()) cancelFlight();
    };
    net?.addEventListener?.('change', onNetwork);
    const onQuiet = () => {
      if (!quiet()) return;
      cancelFlight();
      lift.current?.cancel();
      pull.current?.cancel();
      cutMark();
      cutTitles();
    };
    // The painting in the hand: settled on another place, that place's page comes as a pressed name's would.
    pull.current = bindPull({
      busy: () => !!pending.current || inFlight(),
      arrive(place) {
        const link = document.querySelector<HTMLAnchorElement>(`.site-nav a[href="${place.href}"]`);
        if (link) navigate(new URL(link.href, location.href), link, true);
        else location.assign(place.href);
      },
      ahead(stretch) {
        if (spareTransfers()) return;
        for (const next of [stretch - 1, stretch, stretch + 1]) {
          const place = Object.values(PLACES).find((p) => p.stretch === next && !p.inside && p.page !== 'not-found');
          if (!place) continue;
          prepare(place);
          const href = { home: '/', about: '/about/', work: '/work/', writing: '/writing/', resume: '/resume/' }[
            place.page as string
          ];
          router.prefetch(href ?? '/contact/');
        }
      },
    });
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', onQuiet);
    document.addEventListener('ink:still', onQuiet);
    addEventListener('popstate', onPop, true);
    addEventListener('hashchange', onFragment);
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointerover', onIntent, { passive: true });
    document.addEventListener('focusin', onIntent);
    document.addEventListener('pointerdown', onIntent, { passive: true });
    return () => {
      document.documentElement.classList.remove('controls-ready');
      pull.current?.unbind();
      pull.current = null;
      net?.removeEventListener?.('change', onNetwork);
      offWarm();
      cancelPending();
      cancelFlight();
      motion.removeEventListener('change', onQuiet);
      document.removeEventListener('ink:still', onQuiet);
      if (idle) (typeof cancelIdleCallback === 'function' ? cancelIdleCallback : clearTimeout)(idle);
      removeEventListener('popstate', onPop, true);
      removeEventListener('hashchange', onFragment);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointerover', onIntent);
      document.removeEventListener('focusin', onIntent);
      document.removeEventListener('pointerdown', onIntent);
    };
  }, [router]);

  // Reposition in the same frame as the page swap. While a slow route is loading
  // the old page keeps its paper and remains readable at its current scroll depth.
  useLayoutEffect(() => {
    const here = normPath(pathname);
    visit.current = visitKey(here, !!pending.current && shown.current !== here);
    const before = shown.current;
    if (shown.current === null || shown.current === here) {
      shown.current = here; // the first page (the landscape mounts on it), or the same page again
      return;
    }
    shown.current = here;
    const main = currentMain();
    if (!main) return;
    const wasPulled = !!pending.current?.pulled;
    if (!wasPulled) pull.current?.cancel();
    const p = pending.current;
    const returning = pop.current;
    pop.current = null;
    const kind = p && normPath(p.url.pathname) === here ? 'push' : returning === here ? 'pop' : 'other';
    if (p) {
      finish(p);
      pending.current = null;
    }
    const held = kind === 'push' && coverFlight();
    lift.current?.cancel();
    lift.current = kind === 'push' ? liftBand(held) : null;
    const reading = kind === 'pop' ? restoreReading(main, visit.current) : null;
    const target = reading ? null : hashTarget(kind === 'push' ? (p?.url.hash ?? '') : location.hash);
    if (kind === 'pop') reflectFragment(location.hash);
    if (kind === 'other') {
      // Leave ordinary links and fragments to Next. Only header presses and history travel the scroll.
      cancelFlight();
    } else {
      const html = document.documentElement;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
      else scrollTo({ top: reading?.top ?? 0, behavior: 'instant' });
      html.style.scrollBehavior = prev;
    }
    // (the new page is in, at its top: the band goes back on the scroll's clock once it has reached full size)
    lift.current?.release();

    // the painting: the page's own place (the places table may have guessed wrong, e.g. a 404 under /work/)
    const land = landscape.get();
    const place = placeOf(main);
    const adjacent = before && !skipsPlace(placeForPath(before).stretch, place.stretch);
    const livePan =
      kind === 'pop' ? adjacent && scrollY === 0 && !inFlight() && canPan(land) : kind === 'push' && p?.livePan;
    // The place's name: a pressed neighbour's is on its way already and now has its page; a far name's goes out
    // where it stands as the painting dissolves; Back and Forward carry it as the painting goes.
    const left = before ? placeForPath(before) : null;
    const named = !quiet() && !!left && scrollY === 0 && onScroll(left.page) && onScroll(main.dataset.page);
    const now = PLACES[(main.dataset.page as Place['page']) ?? 'home'];
    if (kind === 'push') arriveTitles();
    if (kind === 'push' && held && named && !adjacent) fadeTitles(left.stretch);
    if (land) {
      // Keep a still-compiling engine at the destination. Its first frame must match the strip that flew there.
      if (kind === 'push' && p?.pulled && canPan(land) && place.stretch === p.dest.stretch) {
        // The hand has set the camera on this place already, and the stage's plates are on show: nothing travels
        // and nothing is cut, the stage is only measured for the new page (below). Any pan, even one of no length,
        // takes the plates down for a frame or two and shows the engine's own canvas: the picture flickered so.
      } else if (quiet() || !livePan) cut(land, place);
      else if (kind === 'pop') {
        travel(land, place, { back: true });
        if (named) panTitles(left.stretch, place.stretch, 400, true);
      } else if (
        p &&
        (place.stretch !== p.dest.stretch || place.distance !== p.dest.distance || place.presence !== p.dest.presence)
      ) {
        void land.panTo(place.stretch, {
          duration: 400,
          ease: 'cubic-out',
          distance: place.distance,
          presence: place.presence,
        });
      }
      try {
        land.rebind(targetsOf(main));
      } catch (err) {
        console.warn('landscape rebind failed', err);
      }
    }

    // A restored scroll position keeps its own opacity. Travel beneath it at the same camera frame.
    if (!livePan && kind === 'pop' && !quiet() && before) {
      fly(placeForPath(before).page, (main.dataset.page as Place['page']) ?? 'home', {
        history: true,
        duration: 400,
      });
      if (named && inFlight()) {
        if (adjacent) flyTitles(left, now, 400, true);
        else fadeTitles(left.stretch);
      }
    }
    // The header's stroke: Back and Forward carry it as the painting goes; then the page's own name has it.
    if (kind === 'pop' && !quiet() && before) travelMark(placeForPath(before).stretch, place.stretch, 400);
    if (quiet()) {
      cutMark();
      cutTitles();
    }
    pull.current?.seat();

    if (reading) restoreFocus(main, reading);
    else if (kind === 'push' || target) focusTitle(main, target);
  }, [pathname]);

  return null;
}
