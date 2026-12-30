'use client';

import { type ComponentType, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { PieceKind } from '@/features/craft/client/Piece';
import styles from '@/features/projects/projects.module.css';

/** A live piece (features/craft/client/Piece): its module and its styles come when the reader nears the sheet. */
type PieceView = ComponentType<{ kind: PieceKind; size: number }>;

export interface HoodItem {
  kind: PieceKind;
  /** the piece's name */
  title: string;
  /** its tie to the project it comes from, in his words */
  tie: ReactNode;
  /** that project's title */
  from: ReactNode;
  /** the gzip size of the piece's data (bytes), said before it loads */
  size: number;
}

/**
 * "Under the hood" on Projects: the three live pieces of the projects at scale, on one sheet, one open at a time.
 * The same three parts as the album over it: an index (the pieces' names), and beside it the open piece: what it is
 * tied to, then the piece itself, running in the reader's browser (features/craft/client/Piece).
 * Nothing of the pieces comes with the page: their module and their styles are asked for when the reader is within
 * three quarters of a window of the sheet (a stylesheet imported here would hold up the page's first paint), the
 * open piece's data when it is half a window away, and a piece never opened is never asked for.
 * A row of the list at scale leads here by the piece's own anchor (#hood-mask), which opens it.
 */
export function Hoods({ items, words }: { items: HoodItem[]; words: { index: string; from: string } }) {
  const [open, setOpen] = useState<PieceKind>(items[0]!.kind);
  const [met, setMet] = useState<PieceKind[]>([items[0]!.kind]); // the pieces opened so far: they stay as they were left
  const sheet = useRef<HTMLDivElement>(null);
  const [View, setView] = useState<PieceView | null>(null);
  const asked = useRef(false);
  /** Ask for the pieces' module, once (asked again by the next press if it did not come). */
  const ask = useCallback(() => {
    if (asked.current) return;
    asked.current = true;
    import('@/features/craft/client/Piece').then(
      (m) => setView(() => m.Piece),
      () => {
        asked.current = false;
      },
    );
  }, []);
  const show = (kind: PieceKind) => {
    ask();
    setOpen(kind);
    setMet((m) => (m.includes(kind) ? m : [...m, kind]));
  };

  // the reader nears the sheet: the pieces' module is asked for
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      ask();
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        ask();
      },
      { rootMargin: '75% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ask]);

  // a piece's own anchor opens it
  useEffect(() => {
    const read = () => {
      const kind = items.find((it) => `#hood-${it.kind}` === location.hash)?.kind;
      if (!kind) return;
      setOpen(kind);
      setMet((m) => (m.includes(kind) ? m : [...m, kind]));
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, [items]);

  return (
    <div className={`sheet ${styles.hoods}`} ref={sheet}>
      {items.map((it) => (
        <span className={styles.hoodAt} id={`hood-${it.kind}`} key={it.kind} />
      ))}
      <div className={styles.hoodIndex}>
        <div className="ledger">
          <p className={`ledger__head ${styles.hoodHead}`}>{words.index}</p>
          {items.map((it) => (
            <button
              type="button"
              className={`ledger__row ${styles.hoodRow}`}
              key={it.kind}
              aria-expanded={it.kind === open}
              aria-controls={`hood-panel-${it.kind}`}
              onClick={() => show(it.kind)}
            >
              <span className={styles.hoodName}>{it.title}</span>
            </button>
          ))}
        </div>
        {items.map((it) => (
          <div className={styles.hoodTie} key={it.kind} hidden={it.kind !== open}>
            <p className={styles.hoodSay}>{it.tie}</p>
            <p className={styles.hoodFrom}>
              <span>{words.from}</span> {it.from}
            </p>
          </div>
        ))}
      </div>
      <div className={styles.hoodStage}>
        {items.map((it) => (
          <div
            className={styles.hoodPanel}
            data-kind={it.kind}
            id={`hood-panel-${it.kind}`}
            key={it.kind}
            role="region"
            aria-label={it.title}
            hidden={it.kind !== open}
          >
            {View && met.includes(it.kind) ? <View kind={it.kind} size={it.size} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
