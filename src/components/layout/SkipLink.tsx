'use client';

import { navigation } from '@content/actions';

/** A native fragment adds a history entry without the App Router's state. Back can then
 *  restore the URL while leaving the next page on screen. Keep the anchor for no-JS visits. */
export function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#main"
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        const main = document.getElementById('main');
        if (!main) return;
        event.preventDefault();
        main.focus({ preventScroll: true });
        main.scrollIntoView({ block: 'start', behavior: 'instant' });
      }}
    >
      {navigation.skip}
    </a>
  );
}
