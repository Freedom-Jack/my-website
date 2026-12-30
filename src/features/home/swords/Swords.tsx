'use client';

import { useEffect, useRef } from 'react';
import styles from '../home.module.css';

/**
 * Home's showpiece: the sword formation, in the painting's own sky (formation.ts says what it is and does). This is
 * its box, laid over the band's box at the page's top, under the header and under what is inscribed. The picture is
 * drawn by the browser, so there is nothing of it in the page as served; its module is asked for only once the page
 * has loaded, so it takes nothing from the first paint.
 */
export function Swords() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = stage.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    let stop: (() => void) | undefined;
    let dead = false;
    let timer = 0;
    const start = () => {
      import('./formation')
        .then((m) => {
          if (dead) return;
          stop = m.fly(el, cv);
          el.setAttribute('data-on', '');
        })
        .catch(() => {});
    };
    const soon = () => {
      timer = window.setTimeout(start, 250);
    };
    if (document.readyState === 'complete') soon();
    else addEventListener('load', soon, { once: true });
    return () => {
      dead = true;
      removeEventListener('load', soon);
      clearTimeout(timer);
      stop?.();
    };
  }, []);
  return (
    <div ref={stage} className={styles.swords} aria-hidden="true">
      <canvas ref={canvas} className={styles.swordsCanvas} />
    </div>
  );
}
