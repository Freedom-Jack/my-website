'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { clipboard } from '@content/actions';
import { Seal } from './Seal';
import styles from './CopyAddress.module.css';

// All buttons write to the same clipboard. A late reply from another address
// must neither leave a second seal nor open a stale dialog over the new one.
type Attempt = { field: string; dismiss: () => void; timer?: number };
let latest: Attempt | undefined;

function forget() {
  clearTimeout(latest?.timer);
  latest = undefined;
}

// Only a denied clipboard write needs a dialog and a selectable field.
function showManual(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  const input = dialog.querySelector('textarea');
  input?.focus();
  input?.select();
}

/** Stay next to the address. If the browser declines, let the reader copy a selected value by hand. */
export function CopyAddress({
  value,
  label,
  subject,
  compact,
  copiedLabel = clipboard.copied,
}: {
  value: string;
  label: string;
  subject?: string;
  compact?: boolean;
  copiedLabel?: string;
}) {
  const description = subject ? clipboard.for.replace('{action}', label).replace('{subject}', subject) : label;
  const field = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<'idle' | 'pending' | 'copied' | 'manual'>('idle');
  const copied = state === 'copied';
  useEffect(() => {
    return () => {
      if (latest?.field === field) forget();
    };
  }, [field]);

  async function copy() {
    latest?.dismiss();
    forget();
    const turn: Attempt = { field, dismiss: () => setState('idle') };
    latest = turn;
    setState('pending');
    try {
      await navigator.clipboard.writeText(value);
      if (latest !== turn) return;
      setState('copied');
      turn.timer = window.setTimeout(() => {
        turn.dismiss();
        forget();
      }, 2300);
    } catch {
      if (latest !== turn) return;
      forget();
      setState('manual');
    }
  }

  return (
    <div className={styles.action} data-js-only>
      <button
        ref={trigger}
        type="button"
        className={styles.copy}
        aria-label={description}
        aria-busy={state === 'pending'}
        data-copied={copied || undefined}
        onClick={copy}
      >
        {copied ? (
          <Seal className={styles.stamp} />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6.4 15.5H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10.5a1 1 0 0 1 1 1v2.4M9 10a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1Z" />
          </svg>
        )}
        <span data-label={compact ? copiedLabel : label}>
          {copied ? copiedLabel : compact ? clipboard.copy : label}
        </span>
      </button>
      <span className="visually-hidden" role="status" aria-atomic="true">
        {copied ? clipboard.receipt.replace('{result}', copiedLabel).replace('{value}', value) : ''}
      </span>
      {state === 'manual' && (
        <dialog
          ref={showManual}
          onClose={() => {
            setState('idle');
            trigger.current?.focus({ preventScroll: true });
          }}
          className={styles.dialog}
          aria-label={description}
        >
          <form method="dialog">
            <label htmlFor={field}>{clipboard.manual}</label>
            <p id={field + '-help'}>{clipboard.help}</p>
            <textarea
              id={field}
              aria-describedby={field + '-help'}
              readOnly
              spellCheck={false}
              rows={value.length > 24 ? 3 : 1}
              value={value}
              onFocus={(e) => e.currentTarget.select()}
              onClick={({ currentTarget }) => {
                if (currentTarget.selectionStart === currentTarget.selectionEnd) currentTarget.select();
              }}
            />
            <button type="submit">{clipboard.done}</button>
          </form>
        </dialog>
      )}
    </div>
  );
}
