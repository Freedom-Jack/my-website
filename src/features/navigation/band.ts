import { quiet } from '@/features/chrome/still';

/**
 * The painting and a page change. While a page is read the painting has gone back behind the page (the band drawn
 * away, smaller; on the live stage the near layers a little more; the page's paper up over it) and the header has
 * its paper: all on the page's scroll timeline (styles/band.css, styles/shell.css). A page change starts wherever
 * the old page was read to and lands at the new page's top, where the painting is a band again and the header stands
 * on its sky. So for the length of the change they are taken off the scroll's clock (html.is-lifting) and eased to
 * what the page's top has: the painting comes forward and the paper goes down off it before it travels. They are
 * held so, and handed back once the new page is in at its top (where the scroll's clock says the same). Three
 * transforms and one opacity, each on its own layer.
 *
 * The scroll's own animations are switched off while this runs, not just out-ranked: Chrome goes on showing a
 * scroll-driven animation over a script's on the same property, whatever the computed style says.
 */
export function liftBand(ms = 380): { release(): void; cancel(): void } {
  const none = { release() {}, cancel() {} };
  const root = document.documentElement;
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header || quiet() || typeof header.animate !== 'function') return none;
  const opts = { id: 'band-lift', duration: ms, easing: 'cubic-bezier(.3, .6, .2, 1)', fill: 'forwards' } as const;
  const lifts: Animation[] = [];
  const done = () => {
    root.classList.remove('is-lifting');
    for (const a of lifts) a.cancel();
  };
  try {
    // (as the scroll's clock has them now, read before they leave it)
    const moved = (el: Element | null) => {
      const t = el ? getComputedStyle(el).transform : 'none';
      return t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)' ? t : null;
    };
    const layers = ['.band', '.band-veil', '.plates__fore']
      .map((q) => document.querySelector<HTMLElement>(q))
      .map((el) => ({ el, at: moved(el) }));
    const paper = Number(getComputedStyle(header, '::before').opacity);
    if (!(paper > 0.01 || layers.some((l) => l.at))) return none;
    root.classList.add('is-lifting');
    lifts.push(header.animate([{ opacity: paper }, { opacity: 0 }], { ...opts, pseudoElement: '::before' }));
    for (const { el, at } of layers)
      if (el && at) lifts.push(el.animate([{ transform: at }, { transform: 'none' }], opts));
  } catch {
    done();
    return none;
  }
  // they hold until the new page is in (release) and they have got there (finished), whichever comes last
  let released = false;
  let finished = false;
  const drop = () => {
    if (released && finished) done();
  };
  void Promise.all(lifts.map((a) => a.finished)).then(
    () => {
      finished = true;
      drop();
    },
    () => {},
  );
  return {
    release() {
      released = true;
      drop();
    },
    cancel: done,
  };
}
