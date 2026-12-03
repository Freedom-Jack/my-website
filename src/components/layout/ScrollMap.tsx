'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import manifest from '../../../public/scenes/band/manifest.json';
import { useCurrent } from '@/features/chrome/current';
import { afterFirstScreen } from '@/features/chrome/first-screen';
import { quiet } from '@/features/chrome/still';
import { bandFile } from '@/features/landscape/band-files';

/**
 * The tail's handscroll (styles/shell.css): the whole painting as one scroll, open at the place this page stands on.
 * It is one strip (public/scenes/band/transit.webp, cut from the engine in the same run as every page's own stills
 * by tools/build-band.ts, at a low density: the same painting as the band's, small; the same strip flies past when a
 * page changes where the engine does not run), on its mount, wound at both ends on its own two rollers. The strip is
 * asked for only as the tail nears, and never with the page's first screen: once that is done and the tail is
 * within a window of the reader, or at once where the tail is itself in the window (features/chrome/first-screen;
 * without a script, the browser's own lazy loading). The window between the rollers shows a few stretches of it; the rest is wound, and comes
 * under the hand: the strip rolls sideways (a finger, a trackpad, the keyboard), and the two rolls thicken and thin
 * with what is wound on each (the pan's own scroll timeline, shell.css).
 * It opens on the current place, and rolls to it when the page changes. Each page's name stands under its own place
 * (the manifest's `places`), and the reach of the strip round a place is that page's link: a press rolls the scroll
 * there and changes the page without leaving the tail (features/navigation).
 * You are here: the whole scroll lies under a mist of the paper, a sheet of it over each place (shell.css), and
 * over the current page's place (or its section's: aria-current) the sheet is lifted, so the painting stands clear
 * and in colour there and goes back into the mist on both sides; its name is in full ink, heavier, with the header's
 * stroke of the brush under it. Under the pointer or the keyboard a place's mist thins. Nothing is current on the
 * 404, which lies beyond the crossing: there the whole scroll lies in the mist, rolled to its east end. The picture
 * is decorative: the names are the links' words.
 */
interface Transit {
  file: string;
  size: [number, number];
  from: number;
  to: number;
  water: number;
  h: number;
  places: Record<string, number>;
}
const T = (manifest as unknown as { transit?: Transit }).transit;
/** What the scroll holds of the strip: from its left edge to world x 6.3, past the crossing, and these rows about the
 *  waterline (window widths of the cut: the sky over the peaks, the near shore). */
const SHOW = 6.3 - (T?.from ?? 0);
const ROWS = { above: 0.34, below: 0.16 };
export function ScrollMap({
  label,
  places,
}: {
  label: string;
  places: ReadonlyArray<{ readonly href: string; readonly label: string; readonly still: string }>;
}) {
  const current = useCurrent();
  const path = usePathname();
  const pan = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const span = T ? T.to - T.from : SHOW;
  const at = places.map((p) => ((T?.places[p.still] ?? 0) * span) / SHOW);
  // a place's reach of the strip: from halfway to the place before it to halfway to the next
  const edge = (i: number) => (i <= 0 ? 0 : i >= at.length ? 1 : (at[i - 1]! + at[i]!) / 2);
  // (where this page lies: its own place, or its section's)
  const lies = current;
  const here = places.findIndex((p) => lies(p.href));
  const hereAt = here < 0 ? 0 : at[here]!;

  // it opens on the current place (the 404: rolled to its east end), and rolls there when the page changes
  const opened = useRef(false);
  useEffect(() => {
    const el = pan.current;
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    const left = here < 0 ? el.scrollWidth : Math.max(0, hereAt * el.scrollWidth - el.clientWidth / 2);
    const roll = opened.current && !quiet() && typeof el.scrollTo === 'function';
    opened.current = true;
    if (roll) el.scrollTo({ left, behavior: 'smooth' });
    else el.scrollLeft = left;
  }, [path, here, hereAt]);

  // the strip's picture: asked for once the tail is within a window of the reader and the page's first screen is
  // done; at once where the tail is in the window itself (a short page, a page opened at its foot)
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = nav.current;
    if (!el || near) return;
    let done = false;
    let within = false;
    const io = new IntersectionObserver(
      (seen) => {
        const s = seen[seen.length - 1]!;
        within = s.isIntersecting;
        if (within && (done || s.boundingClientRect.top < innerHeight)) setNear(true);
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(el);
    const off = afterFirstScreen(() => {
      done = true;
      if (within) setNear(true);
    });
    return () => {
      off();
      io.disconnect();
    };
  }, [near]);

  const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
  const rows = ROWS.above + ROWS.below;
  // (a static WebP the band tool cut)
  const art = T ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="scrollmap__art"
      src={bandFile(T.file)}
      alt=""
      width={T.size[0]}
      height={T.size[1]}
      loading="lazy"
      decoding="async"
      style={{
        width: pc(span / SHOW),
        height: pc(T.h / rows),
        top: pc(-(T.water - ROWS.above) / rows),
      }}
    />
  ) : null;
  return (
    <nav className="scrollmap" aria-label={label} ref={nav}>
      <div className="scrollmap__pan" ref={pan}>
        <div
          className="scrollmap__strip"
          style={{ '--strip-ratio': `${SHOW} / ${rows}`, '--strip-shown': SHOW } as CSSProperties}
        >
          {art ? (
            <span className="scrollmap__window" aria-hidden="true">
              {near ? art : <noscript>{art}</noscript>}
            </span>
          ) : null}
          <ol role="list">
            {places.map((p, i) => {
              const a = edge(i);
              const b = edge(i + 1);
              return (
                <li key={p.href} style={{ insetInlineStart: pc(a), inlineSize: pc(b - a) }}>
                  <Link
                    href={p.href}
                    aria-current={lies(p.href)}
                    prefetch={false}
                    // (where the place stands in its reach, 0 to 1: its name stands there, and its mist is laid from
                    // it: styles/shell.css. One short number a place in the page's HTML)
                    style={{ '--at': Number(((at[i]! - a) / (b - a)).toFixed(4)) } as CSSProperties}
                    onFocus={(e) => {
                      // (the link is its whole reach of the strip: the keyboard brings its name into the window.
                      // Only the keyboard: under a pointer the strip must not move between the press and the
                      // release, or the release falls on another place and nothing is pressed at all)
                      const a = e.currentTarget;
                      if (a.matches(':focus-visible'))
                        a.querySelector('.scrollmap__name')?.scrollIntoView({ inline: 'center', block: 'nearest' });
                    }}
                  >
                    <i className="scrollmap__mist" aria-hidden="true" />
                    <span className="scrollmap__name">{p.label}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </nav>
  );
}
