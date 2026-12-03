'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * "Copy link", in a post's bar: a real button that copies the post's address (the site's own, wherever it is read).
 * Its words become "Link copied" for a moment; a polite live region says so on every copy. If the clipboard is
 * unavailable nothing claims it was copied. Hidden without a script (data-js-only): the address bar is there.
 */
const REST_MS = 2600;

async function copy(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function CopyLink({
  url,
  label,
  done,
  className,
}: {
  url: string;
  label: string;
  done: string;
  className?: string;
}) {
  const [on, setOn] = useState(false);
  const [said, setSaid] = useState('');
  const timer = useRef(0);
  const frame = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const onClick = async () => {
    if (!(await copy(url))) return;
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    setOn(true);
    setSaid('');
    // (the next frame: a fresh text node, so it is announced on every copy)
    frame.current = requestAnimationFrame(() => setSaid(done));
    timer.current = window.setTimeout(() => {
      setOn(false);
      setSaid('');
    }, REST_MS);
  };

  return (
    <>
      <button type="button" className={className} onClick={onClick} data-js-only="" data-done={on ? '' : undefined}>
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          {on ? (
            <path d="M4.5 10.5 8 14l7.5-8" />
          ) : (
            <>
              <path d="M8.6 11.4a3.2 3.2 0 0 0 4.5 0l2.6-2.6a3.2 3.2 0 0 0-4.5-4.5l-1 1" />
              <path d="M11.4 8.6a3.2 3.2 0 0 0-4.5 0l-2.6 2.6a3.2 3.2 0 0 0 4.5 4.5l1-1" />
            </>
          )}
        </svg>
        {on ? done : label}
      </button>
      <span className="visually-hidden" role="status">
        {said}
      </span>
    </>
  );
}
