import type { Page } from '@playwright/test';

/**
 * A hand's quick move with the mouse, every event carrying the time the hand made it. The pull and Work's names
 * read the hand's speed from the times of its last moves (RECENT, 90 ms, in pull.ts and Moorings.tsx), and their
 * listeners are passive: a busy machine delivers the moves late, or several in one frame as one, and a flick sent
 * by the clock then reads as a hand at rest, so no page comes. Stamped, the flick is the same on any machine. The
 * events are still sent a few ms apart, so an idle machine takes them one by one as before.
 *
 * `press` lays the button down at a point; `move` goes to a point `ms` after the press; `lift` lets go there.
 * Keep a flick shorter than RECENT, so the press and the last move both lie inside what the law reads.
 */
export async function hand(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  // (stamped a little in the past, so no event is dated after the moment it is sent)
  const t0 = Date.now() / 1000 - 0.1;
  const send = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number, y: number, ms: number) =>
    cdp.send('Input.dispatchMouseEvent', {
      type,
      x,
      y,
      button: 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      clickCount: 1,
      timestamp: t0 + ms / 1000,
    });
  return {
    press: (x: number, y: number) => send('mousePressed', x, y, 0),
    move: (x: number, y: number, ms: number) => send('mouseMoved', x, y, ms),
    lift: async (x: number, y: number, ms: number) => {
      await send('mouseReleased', x, y, ms);
      await cdp.detach();
    },
  };
}
