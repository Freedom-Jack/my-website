/**
 * After the first screen. What a page's first screen does not need (a picture well down the page, the strip a page
 * change flies past) is asked for only once the page has loaded and a beat has gone by, so that on a slow line it
 * never takes a share of the first screen's own painting and fonts.
 * A browser's own lazy loading does not do this: it asks for a picture thousands of pixels before the window reaches
 * it, and further still in a browser newly opened (which is also how Lighthouse measures), so on a phone a lazy
 * picture near the page's foot is asked for together with the first screen's.
 * Returns the way to call it off.
 */
const BEAT = 1200;

export function afterFirstScreen(run: () => void): () => void {
  let timer = 0;
  const wait = () => {
    timer = window.setTimeout(run, BEAT);
  };
  if (document.readyState === 'complete') wait();
  else addEventListener('load', wait, { once: true });
  return () => {
    removeEventListener('load', wait);
    clearTimeout(timer);
  };
}
