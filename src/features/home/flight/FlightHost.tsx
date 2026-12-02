'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { quiet } from '@/features/chrome/still';

/**
 * Home's sword flight (flight/Flight): its script, mounted once in the root layout, as the Ask's is. All a page
 * pays for it before it is wanted is this: on a page that holds one (`[data-flight]`), a watch for the visitor's
 * first movement (a scroll, a pointer, a key) and for the flight coming near the window. Only when both have
 * happened is the flight fetched (one small chunk), in an idle moment: a page that is only loaded never pays for
 * it. Every other page pays one query for a flight it has not got.
 *
 * The game itself lives in its own repo, ink-arcade (`ink-arcade/flight`), pinned here to a release tag in
 * package.json; a new release reaches the site as a change to that one line. The site keeps what is its own: the
 * markup, the pictures and the words (Flight.tsx), the Still switch and the preview-only handle, passed in below.
 */
const FIRST = ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'keydown'] as const;

export function FlightHost() {
  const path = usePathname();
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('[data-flight]');
    if (!el) return;
    let gone = false;
    let moved = false;
    let close = false;
    let asked = false;
    let idle = 0;
    let detach: (() => void) | null = null;
    const start = async () => {
      const { attach } = await import('ink-arcade/flight');
      if (gone) return;
      const undo = await attach(el, { quiet, quietEvent: 'ink:still', qa: process.env.NEXT_PUBLIC_INK_QA === '1' });
      if (gone) undo();
      else detach = undo;
    };
    const maybe = () => {
      if (asked || !moved || !close) return;
      asked = true;
      near.disconnect();
      if ('requestIdleCallback' in window) idle = requestIdleCallback(() => void start(), { timeout: 1200 });
      else void start();
    };
    const near = new IntersectionObserver(
      (entries) => {
        close = entries.some((e) => e.isIntersecting);
        maybe();
      },
      { rootMargin: '500px 0px' },
    );
    near.observe(el);
    const onFirst = () => {
      moved = true;
      FIRST.forEach((type) => window.removeEventListener(type, onFirst));
      maybe();
    };
    FIRST.forEach((type) => window.addEventListener(type, onFirst, { passive: true }));
    return () => {
      gone = true;
      near.disconnect();
      if (idle && 'cancelIdleCallback' in window) cancelIdleCallback(idle);
      FIRST.forEach((type) => window.removeEventListener(type, onFirst));
      detach?.();
    };
  }, [path]);
  return null;
}
