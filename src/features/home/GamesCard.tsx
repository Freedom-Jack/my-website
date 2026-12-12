'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The browser's lazy margin reaches the games even at the very top of Home. BootScript releases the pictures on
 * the first scroll, without waiting for React. Also release them if the card is already close in a tall window.
 * Only the resting pictures wait. The stage and thumbnail boxes keep their size, and the full art is still
 * selected by hover and focus alone. Without JS the original lazy images stand.
 */
export function GamesCard({ className, children }: { className: string; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const el = card.current;
    if (!el || ready || !document.documentElement.classList.contains('games-wait')) return;
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setReady(true);
      },
      { rootMargin: '180px 0px' },
    );
    near.observe(el);
    return () => near.disconnect();
  }, [ready]);

  return (
    <div
      ref={card}
      className={className}
      data-games=""
      data-wait={ready ? undefined : ''}
      onFocus={() => setReady(true)}
    >
      {children}
    </div>
  );
}
