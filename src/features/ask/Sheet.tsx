'use client';

import { usePathname } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { ask as words } from '@content/pages/ask';
import { quiet } from '@/features/chrome/still';
import { homeward, Instrument, type InstrumentHandle } from './Instrument';
import styles from './sheet.module.css';

/**
 * "Ask the painting": the panel the header's door brings, on every page. The one thing on the site with an edge of
 * its own: a sheet of the page's paper that floats under the header's bar, as a Mac's search does, with the
 * instrument in it (Instrument.tsx: the question line, what was found, how it was found). The painting stays in view
 * above it and travels to the place that holds an answer.
 *
 * While it is open the page behind is inert and does not scroll, Tab stays inside, and Escape, "Close" or the door
 * close it: the painting comes home and the focus is back where it came from. A link inside it (a "From", a place)
 * closes it and is followed by the site's own navigation.
 */
export interface SheetHandle {
  close(): void;
  focus(): void;
}
export interface SheetProps {
  /** the question it opens with (an example pressed somewhere on the page), or '' */
  ask: string;
  /** what opened it: the focus goes back there */
  from: HTMLElement | null;
  /** the host's way to it while it is open (the door closes it; "/" goes to its line) */
  onHandle: (h: SheetHandle | null) => void;
  onClosed: () => void;
}

export function Sheet({ ask, from, onHandle, onClosed }: SheetProps) {
  const root = useRef<HTMLDivElement>(null);
  const instrument = useRef<InstrumentHandle>(null);
  const [leaving, setLeaving] = useState(false);
  const gone = useRef(false);
  const release = useRef<((back: boolean) => void) | null>(null);
  const pathname = usePathname();

  // ------------------------------------------------------------------ opening and closing
  // The page behind is held while the panel is open: inert, and its scroll locked where it stands.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const behind = [...document.querySelectorAll<HTMLElement>('#main, .tail, .skip-link')];
    const door = document.querySelector<HTMLElement>('.ask-door');
    for (const el of behind) el.inert = true;
    door?.setAttribute('aria-expanded', 'true');
    html.style.overflow = 'hidden';
    html.style.scrollbarGutter = 'stable';
    // (opened by an example: the focus on the panel itself, so a phone's keyboard stays down over the answer)
    if (ask) root.current?.focus({ preventScroll: true });
    let released = false;
    release.current = (back) => {
      if (released) return;
      released = true;
      for (const el of behind) el.inert = false;
      door?.setAttribute('aria-expanded', 'false');
      html.style.overflow = '';
      html.style.scrollbarGutter = '';
      homeward(back); // (a page change takes the painting and the focus from here)
      if (back) (from?.isConnected ? from : door)?.focus({ preventScroll: true });
    };
    return () => release.current?.(false);
  }, [ask, from]);

  /** @param back  true: closed by the reader (everything goes back where it was); false: a link was followed */
  const leave = useCallback(
    (back: boolean) => {
      if (gone.current) return;
      gone.current = true;
      instrument.current?.stop();
      onHandle(null);
      release.current?.(back);
      if (quiet()) return onClosed();
      setLeaving(true);
      setTimeout(onClosed, 200);
    },
    [onHandle, onClosed],
  );

  useEffect(() => {
    onHandle({ close: () => leave(true), focus: () => instrument.current?.focus() });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      leave(true);
    };
    // a link, inside the panel or in the header: the site's own navigation has it (features/navigation, at the
    // document); the panel only gets out of its way
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('a[href]')) leave(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
      onHandle(null);
    };
  }, [onHandle, leave]);

  // Back or Forward while it is open: the page under it is another page now
  const opened = useRef(pathname);
  useEffect(() => {
    if (opened.current !== pathname) leave(false);
  }, [pathname, leave]);

  /** Tab stays inside the panel. */
  const onTab = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || !root.current) return;
    const stops = [...root.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input')];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    const to = e.shiftKey ? (at <= 0 ? stops.length - 1 : -1) : at === stops.length - 1 ? 0 : -1;
    if (to < 0 || !stops[to]) return;
    e.preventDefault();
    stops[to].focus();
  };

  return (
    <div
      ref={root}
      className={styles.sheet}
      id="ask-sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-title"
      tabIndex={-1}
      data-leaving={leaving ? '' : undefined}
      onKeyDown={onTab}
    >
      <Instrument
        ref={instrument}
        id="ask"
        variant="sheet"
        placeholder={words.placeholder}
        tries={words.tries}
        hint={words.hint}
        ask={ask}
        autoFocus={!ask}
        onClose={() => leave(true)}
      />
    </div>
  );
}
