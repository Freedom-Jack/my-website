'use client';

import type { ReactNode } from 'react';
import { revealArtwork } from '@/components/ui/reveal-artwork';
import styles from './about.module.css';

/** The note and image remain in the document with scripts off. */
export function LaunchCover({ children }: { children: ReactNode }) {
  return (
    <details
      id="launch-artwork"
      data-reading-key="launch-artwork"
      suppressHydrationWarning
      className={styles.launch}
      onToggle={({ currentTarget: note }) => {
        if (note.hasAttribute('data-restore')) {
          note.removeAttribute('data-restore');
          return;
        }
        if (note.open) revealArtwork(note);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus({ preventScroll: true });
        }
      }}
    >
      {children}
    </details>
  );
}
