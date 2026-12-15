'use client';

import { useSyncExternalStore } from 'react';
import { motion } from '@content/actions';
import { isStill, setStill } from '@/features/chrome/still';

const subscribe = (fn: () => void) => {
  document.addEventListener('ink:still', fn);
  return () => document.removeEventListener('ink:still', fn);
};

export function StillToggle() {
  const paused = useSyncExternalStore(subscribe, isStill, () => false);
  const hint = paused ? motion.paused : motion.hint;
  return (
    <>
      <button
        className="still-toggle"
        data-js-only
        type="button"
        data-paused={paused || undefined}
        aria-describedby="still-hint"
        title={hint}
        onClick={() => setStill(!paused)}
      >
        {paused ? motion.resume : motion.pause}
      </button>
      <span className="visually-hidden" id="still-hint">
        {hint}
      </span>
    </>
  );
}
