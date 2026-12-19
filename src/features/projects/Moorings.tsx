'use client';

import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { quiet } from '@/features/chrome/still';
import { easeRide, rideTo } from '@/features/landscape/ride';
import {
  NOTCH,
  advance,
  heading,
  hold,
  nearest,
  pullTo,
  release,
  rest,
  type Scroll,
} from '@/features/navigation/scroll-law';
import { view } from './river';
import styles from './moorings.module.css';

/**
 * THE MOORINGS: his open projects along the river, and the river is the painting's own. Every project is named in
 * one column on the paper, the header's stroke lies under the open one, as it lies under the current place's name
 * in the header, and the project it lies at is open beside the names as one leaf.
 *
 * Each project has its own view of the river town (./river.ts): going from one name to the next is a short ride
 * along the waterfront, and it is the painting that moves (features/landscape/ride.ts), at the page's top and
 * behind the page as it is read. The words never move: the leaf changes in place.
 *
 * At rest the stroke is the open name's own, drawn by the stylesheet with nothing measured. The names' column can
 * be taken in the hand anywhere and the stroke pulled along it: stroke and painting move with the hand, carry on
 * when let go and settle at a name, by the handscroll's own law (features/navigation/scroll-law.ts, a name for a
 * place). A press on a name, or an arrow key, sends them there. While the stroke is between two names the leaf's
 * words keep their place and go a little into the mist; the leaf of the name it is bound for stands there, and
 * when the stroke arrives its drawing inks itself in once.
 *
 * The hand is never taken from the reader: the wheel and a finger's vertical swipe scroll the page (a finger
 * presses a name; only a mouse pulls a column that runs down the page). Where nothing may move (reduced motion,
 * Pause motion) the names do everything, the leaf changes at once and the painting stays where the page puts it.
 * Without script every leaf stands in order and the names are plain links to them. Nothing runs when nothing
 * moves.
 */
export interface Mooring {
  repo: string;
  title: string;
  /** the year it began and where it stands */
  facts: string;
}

interface Props {
  /** what the index is called */
  label: string;
  /** what the leaves are called together */
  heading: string;
  items: Mooring[];
  /** each project's leaf, in the same order */
  leaves: ReactNode[];
  /** the leaves' own class (the drawings' edition) */
  className?: string;
}

/** A sideways or downward move this long (CSS px) is a pull; less is still a press. */
const SLOP = 5;
/** The hand's speed is read over its last moves, this far back (ms). */
const RECENT = 90;
/**
 * The law's throw was made for places a window apart; the names lie a hand's width apart. So a throw is reckoned
 * against a hand's reach (this many names to one of the law's places): the same flick of the wrist that sends
 * the painting one place on sends the stroke one name on, and no ordinary pull runs the column out. Where the
 * stroke is under the hand is never scaled: it moves with it, one for one.
 */
const REACH = 3;
/** The stroke lies this far under its name's letters (CSS px): the stylesheet's own, for the resting stroke. */
const UNDER = 3;

/** Where the stroke lies under a name, in the column's box (CSS px), and how tall the name's letters stand. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Hand {
  go(to: number): void;
}

export function Moorings({ label, heading: title, items, leaves, className }: Props) {
  const count = items.length;
  const [open, setOpen] = useState(0);
  const index = useRef<HTMLElement | null>(null);
  const stroke = useRef<HTMLSpanElement | null>(null);
  const sheet = useRef<HTMLElement | null>(null);
  const hand = useRef<Hand | null>(null);
  // (a pull that began on a name ends in a click on it: that click is not a press)
  const dragged = useRef(false);
  const repos = items.map((p) => p.repo).join('|');

  useEffect(() => {
    const column = index.current;
    const leaf = sheet.current;
    if (!column || !leaf || !count) return;
    const names = repos.split('|');
    const last = count - 1;
    let scroll: Scroll = rest(0, last);
    let shown = 0;
    let origin = 0;
    let raf = 0;
    let clock = 0;
    let pointer: { id: number; x: number; y: number; named: boolean } | null = null;
    let grabbed: { y: number; at: number; unit: number } | null = null;
    let moves: { t: number; y: number }[] = [];
    // (the names' boxes, measured once a move and never while nothing moves)
    let boxes: Box[] | null = null;

    const measure = (): Box[] => {
      const frame = column.getBoundingClientRect();
      return Array.from(column.querySelectorAll<HTMLElement>('li a > span:first-child'), (name) => {
        const r = name.getBoundingClientRect();
        return { x: r.left - frame.left, y: r.bottom - frame.top + UNDER, w: r.width, h: r.height };
      });
    };
    /** From one name's stroke to the next (CSS px): the length of a place along the column. */
    const pitch = () => {
      boxes ??= measure();
      const a = boxes[0];
      const b = boxes[boxes.length - 1];
      return a && b && b.y > a.y ? (b.y - a.y) / (boxes.length - 1) : 96;
    };
    /** The travelling stroke, where the column's position is: under a name at a whole number, between two on the
     *  way, and a little past the last when the hand pulls it there. */
    const lay = (at: number) => {
      const el = stroke.current;
      boxes ??= measure();
      if (!el || !boxes.length) return;
      const k = Math.min(Math.max(0, last - 1), Math.max(0, Math.floor(at)));
      const a = boxes[k]!;
      const b = boxes[k + 1] ?? { ...a, y: a.y + pitch() };
      const f = at - k;
      const mix = (p: number, q: number) => p + (q - p) * f;
      el.style.translate = `${mix(a.x, b.x).toFixed(2)}px ${mix(a.y, b.y).toFixed(2)}px`;
      el.style.width = `${Math.max(4, mix(a.w, b.w)).toFixed(2)}px`;
    };
    const show = (k: number) => {
      if (k === shown) return;
      shown = k;
      setOpen(k);
    };
    const paint = () => {
      const k = heading(scroll);
      lay(scroll.at);
      // (the painting rides with the stroke: its view of the town is where the stroke is between two names)
      rideTo(view(scroll.at, count));
      show(k);
      // (the leaf keeps its place and goes into the mist as the stroke leaves its name)
      leaf.style.opacity = (1 - 0.74 * Math.min(1, Math.abs(scroll.at - k) * 2)).toFixed(3);
    };
    const moving = (on: boolean) => {
      if (!on) boxes = null;
      column.toggleAttribute('data-moving', on);
      leaf.toggleAttribute('data-moving', on);
    };
    const remember = (k: number) => {
      const hash = `#row-${names[k]}`;
      if (location.hash === hash || (!location.hash && k === 0)) return;
      try {
        history.replaceState(history.state, '', hash);
      } catch {
        /* the address stays as it was */
      }
    };
    const draw = (k: number) =>
      leaf.children[k]?.querySelector('figure')?.dispatchEvent(new CustomEvent('ink:draw-plate'));

    /** The stroke lies at a name: nothing is left to run. `rode`: stroke and painting came there together;
     *  else the project came by its address alone, and the painting eases to its view by itself. */
    const land = (rode: boolean) => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clock = 0;
      grabbed = null;
      const k = scroll.at;
      show(k);
      leaf.style.removeProperty('opacity');
      moving(false);
      column.removeAttribute('data-held');
      remember(k);
      if (rode) rideTo(view(k, count));
      else easeRide(view(k, count));
      if (rode && k !== origin && !quiet()) draw(k);
      origin = k;
    };
    const frame = (now: number) => {
      raf = 0;
      if (scroll.mode === 'free') {
        scroll = advance(scroll, clock ? (now - clock) / 1000 : 1 / 60);
        clock = now;
      }
      paint();
      if (scroll.mode === 'free') raf = requestAnimationFrame(frame);
      else if (scroll.mode === 'rest') land(true);
    };
    const ask = () => {
      raf ||= requestAnimationFrame(frame);
    };
    /** Put the stroke at a name at once: a fragment, or a reader who has asked for no motion. */
    const cut = (to: number) => {
      scroll = rest(to, last);
      land(false);
    };
    /** Send it there along the column: the name's own notch has it from here. */
    const go = (to: number) => {
      const k = Math.min(last, Math.max(0, to));
      if (quiet()) return cut(k);
      if (scroll.mode === 'rest' && scroll.at === k) return;
      moving(true);
      lay(scroll.at);
      scroll = { ...scroll, mode: 'free', goal: k, pull: NOTCH / Math.max(1, Math.abs(k - scroll.at)), owed: 0 };
      clock = 0;
      ask();
    };
    hand.current = { go };

    const begin = (y: number) => {
      if (!(column.offsetHeight > 0)) return false;
      scroll = hold(scroll);
      moving(true);
      grabbed = { y, at: scroll.at, unit: pitch() };
      lay(scroll.at);
      column.setAttribute('data-held', '');
      return true;
    };
    const onDown = (e: PointerEvent) => {
      // (a finger's vertical move is the page's own scroll: a column that runs down the page is pulled by a mouse)
      if (pointer || !e.isPrimary || e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || quiet()) return;
      pointer = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        named: e.target instanceof Element && !!e.target.closest('a'),
      };
      moves = [{ t: e.timeStamp, y: e.clientY }];
      dragged.current = false;
      // (a hand on a stroke that is still running catches it where it is)
      if (scroll.mode === 'free' && begin(e.clientY)) column.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!pointer || e.pointerId !== pointer.id) return;
      if (!grabbed) {
        const dx = e.clientX - pointer.x;
        const dy = e.clientY - pointer.y;
        if (Math.abs(dx) > SLOP * 2 && Math.abs(dx) > Math.abs(dy)) {
          pointer = null;
          return;
        }
        if (Math.abs(dy) < SLOP) return;
        if (!begin(e.clientY)) {
          pointer = null;
          return;
        }
        try {
          column.setPointerCapture(e.pointerId);
        } catch {
          /* the pointer is gone already */
        }
      }
      if (!grabbed) return;
      // (only a pull that began on a name is followed by a click on one: a pull on the paper beside them must not
      // swallow the next press, which may come from the keyboard)
      dragged.current = pointer.named;
      moves.push({ t: e.timeStamp, y: e.clientY });
      if (moves.length > 12) moves.shift();
      scroll = pullTo(scroll, grabbed.at + (e.clientY - grabbed.y) / grabbed.unit);
      ask();
    };
    const onUp = (e: PointerEvent) => {
      if (!pointer || e.pointerId !== pointer.id) return;
      const start = pointer;
      pointer = null;
      if (grabbed) {
        const recent = moves.filter((m) => e.timeStamp - m.t <= RECENT);
        const a = recent[0];
        const b = recent[recent.length - 1];
        const still = e.type === 'pointercancel' || !a || !b || b.t - a.t < 8;
        const thrown = still ? 0 : (b.y - a.y) / ((b.t - a.t) / 1000) / grabbed.unit / REACH;
        const travel = Math.abs(scroll.at - grabbed.at) / REACH;
        grabbed = null;
        column.removeAttribute('data-held');
        // (the click that ends this pull, if there is one, comes before this; no later press is taken for it)
        setTimeout(() => {
          dragged.current = false;
        }, 0);
        scroll = release(scroll, thrown, travel);
        clock = 0;
        ask();
        return;
      }
      // A press on the column beside a name sends the stroke to the name nearest it.
      if (e.type !== 'pointerup' || (e.target instanceof Element && e.target.closest('a'))) return;
      const box = column.getBoundingClientRect();
      if (!(box.height > 0) || Math.abs(e.clientY - start.y) > SLOP) return;
      const y = e.clientY - box.top;
      const off = measure().map((b) => Math.abs(y - (b.y - b.h / 2)));
      go(off.indexOf(Math.min(...off)));
    };

    /** `#row-<repo>` (an answer's link, a shared address, Back): that project, open. */
    const named = (hash: string) => {
      const id = decodeURIComponent(hash.replace(/^#/, ''));
      return names.findIndex((repo) => id === `row-${repo}` || id === `leaf-${repo}`);
    };
    const fromAddress = () => {
      const k = named(location.hash);
      if (k >= 0 && (k !== scroll.at || scroll.mode !== 'rest')) cut(k);
    };
    const onLink = (e: Event) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href*="#"]') : null;
      if (!a || column.contains(a) || a.pathname !== location.pathname) return;
      const k = named(a.hash);
      if (k >= 0) cut(k);
    };
    const onQuiet = () => {
      if (!quiet() || scroll.mode === 'rest') return;
      pointer = null;
      cut(scroll.mode === 'free' ? scroll.goal : nearest(scroll.at, last));
    };
    const onResize = () => {
      // (the window changed under a pull: its measure is stale)
      if (grabbed) cut(nearest(scroll.at, last));
    };

    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    column.addEventListener('pointerdown', onDown);
    column.addEventListener('pointermove', onMove);
    column.addEventListener('pointerup', onUp);
    column.addEventListener('pointercancel', onUp);
    document.addEventListener('click', onLink);
    document.addEventListener('ink:still', onQuiet);
    preference.addEventListener('change', onQuiet);
    addEventListener('hashchange', fromAddress);
    addEventListener('popstate', fromAddress);
    addEventListener('resize', onResize, { passive: true });
    fromAddress();
    // (from here the open leaf is this component's to say, no longer the address's own :target)
    leaf.setAttribute('data-live', '');
    return () => {
      if (raf) cancelAnimationFrame(raf);
      hand.current = null;
      column.removeEventListener('pointerdown', onDown);
      column.removeEventListener('pointermove', onMove);
      column.removeEventListener('pointerup', onUp);
      column.removeEventListener('pointercancel', onUp);
      document.removeEventListener('click', onLink);
      document.removeEventListener('ink:still', onQuiet);
      preference.removeEventListener('change', onQuiet);
      removeEventListener('hashchange', fromAddress);
      removeEventListener('popstate', fromAddress);
      removeEventListener('resize', onResize);
    };
  }, [count, repos]);

  // The page leaves: the painting goes back to the place's own view (nothing, where a pull has taken it to the
  // next place already).
  useLayoutEffect(() => () => easeRide(0), []);

  function press(e: MouseEvent<HTMLAnchorElement>, index: number) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || !hand.current) return;
    e.preventDefault();
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    hand.current.go(index);
  }

  function keys(e: KeyboardEvent<HTMLAnchorElement>, index: number) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !hand.current) return;
    let to = index;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = Math.min(count - 1, index + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = Math.max(0, index - 1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = count - 1;
    else return;
    e.preventDefault();
    e.currentTarget.closest('ol')?.querySelectorAll<HTMLAnchorElement>('a')[to]?.focus({ preventScroll: true });
    hand.current.go(to);
  }

  return (
    <>
      <nav className={styles.index} aria-label={label} ref={index} data-many={count > 5 || undefined}>
        <span className={styles.boat} ref={stroke} aria-hidden="true" />
        <ol>
          {items.map((p, i) => (
            <li key={p.repo}>
              <a
                href={`#row-${p.repo}`}
                aria-current={i === open ? 'true' : undefined}
                draggable={false}
                onClick={(e) => press(e, i)}
                onKeyDown={(e) => keys(e, i)}
              >
                <span className={styles.name}>{p.title}</span>
                <span className={styles.since}>{p.facts}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <section
        id="open"
        aria-label={title}
        className={className ? `${styles.leaves} ${className}` : styles.leaves}
        ref={sheet}
      >
        {leaves.map((leaf, i) => {
          const { repo } = items[i]!;
          return (
            <article
              key={repo}
              className={styles.leaf}
              id={`leaf-${repo}`}
              aria-labelledby={`row-${repo}`}
              data-open={i === open ? '' : undefined}
            >
              {leaf}
            </article>
          );
        })}
      </section>
    </>
  );
}
