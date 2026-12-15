'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { work } from '@content/pages/work';
import type { NoteMeta } from '@/features/writing/notes';
import typeset from '@/features/writing/article.module.css';
import styles from './essay.module.css';

function headings(article: HTMLDetailsElement) {
  return Array.from(article.querySelectorAll<HTMLElement>('[data-prose] > h2[id]'));
}

function moveTo(article: HTMLDetailsElement, section?: string) {
  const to = (section && headings(article).find((h) => h.id === section)) || article.querySelector('summary');
  if (!to) return;
  if (section && to.matches('h2')) to.tabIndex = -1;
  to.focus({ preventScroll: true });
  to.scrollIntoView({ block: 'start', behavior: 'instant' });
}

// A return target is useful only while this article is open. No question
// text goes into an address, the site's reading history or the search index.
const sources = new WeakMap<HTMLDetailsElement, HTMLButtonElement>();
export function readEssay(id: string, section: string | undefined, source: HTMLButtonElement) {
  const article = document.getElementById(id);
  if (!(article instanceof HTMLDetailsElement)) return;
  sources.set(article, source);
  article.setAttribute('data-from-question', '');
  article.open = true;
  moveTo(article, section);
}

type Props = {
  id: string;
  duration: string;
  sections: NoteMeta['sections'];
  heading: ReactNode;
  children: ReactNode;
  copy: ReactNode;
};

// Two small drawings of the type on the page, one for the opening and one
// for a new heading. The red edge follows the passage being read.
function Slip({ first }: { first: boolean }) {
  return (
    <svg
      viewBox="0 0 36 43"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth=".95"
    >
      <path d="M5 2Q17 1 32 3L31 40Q16 39 4 41L5 2Z" fill="var(--paper)" />
      <path d="M3 7Q2 19 2.5 39M9 9l15 .25" strokeWidth="1.8" />
      <path
        opacity=".68"
        d={
          first
            ? 'M9 15l18-.4M9 18l16 .25M9 21l9-.2M12 27l15-.4M12 30l12 .3M12 33h8'
            : 'M9 15l17-.3M9 18h12M9 22q10-.2 18 0M9 26h18M9 30l18 .1M9 34h18M15 22v12M21 22l.35 12'
        }
      />
      {first && <path d="M9 25v9" />}
      <path d="M24 2l-.1 8 2.3-2.5L28 10V2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function EssayReader({ id, duration, sections, heading, children, copy }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [opened, setOpened] = useState(false);
  const [current, setCurrent] = useState('');
  useEffect(() => {
    setOpened(!!ref.current?.open);
  }, []);
  useEffect(() => {
    const article = ref.current;
    if (!article || !opened || !sections.length) return;
    const list = headings(article);
    const wide = matchMedia('(min-width:51.01rem) and (min-height:34rem)');
    const update = () => {
      const top = innerHeight * 0.39;
      setCurrent(list.findLast((h) => h.getBoundingClientRect().top <= top)?.id ?? '');
    };
    const listen = () => {
      window.removeEventListener('scroll', update);
      if (wide.matches) {
        update();
        window.addEventListener('scroll', update, { passive: true });
      }
    };
    listen();
    wide.addEventListener('change', listen);
    return () => {
      wide.removeEventListener('change', listen);
      window.removeEventListener('scroll', update);
    };
  }, [opened, sections.length]);

  function close() {
    const article = ref.current!;
    const source = sources.get(article);
    article.open = false;
    if (source?.isConnected) {
      source.focus({ preventScroll: true });
      source.closest('section')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    } else moveTo(article);
  }

  return (
    <details
      ref={ref}
      id={id}
      suppressHydrationWarning
      onToggle={({ currentTarget: el }) => {
        setOpened(el.open);
        if (!el.open) {
          sources.delete(el);
          el.removeAttribute('data-from-question');
        }
      }}
    >
      {heading}
      <div className={styles.leaf}>
        {sections.length > 0 && (
          <div className={styles.margin} data-js-only role="group" aria-label={work.inArticle}>
            <span>{duration}</span>
            {[{ id: '', text: work.beginning }, ...sections].map(({ id, text }) => (
              <button
                key={id}
                type="button"
                aria-current={opened && current === id ? 'location' : undefined}
                onClick={() => moveTo(ref.current!, id)}
              >
                <Slip first={!id} />
                <span>{text}</span>
              </button>
            ))}
          </div>
        )}
        <div className={`${typeset.prose} ${styles.text}`} data-prose="">
          {children}
        </div>
        <div className={styles.actions}>
          {copy}
          <button type="button" data-js-only onClick={close}>
            <span>{work.closeArticle}</span>
            <span>{work.backToQuestion}</span>
            <svg
              width="15"
              height="15"
              viewBox="0 0 16 16"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            >
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>
      </div>
    </details>
  );
}
