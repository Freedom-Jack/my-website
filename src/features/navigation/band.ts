import { quiet } from '@/features/chrome/still';

/** For engines without scroll timelines, advance the same paused CSS keyframes.
 *  The hidden anchor resolves svh and the page-specific length on layout, never
 *  on wheel input. Stop writing once the ink has reached its reading strength. */
export function bindReadingMotion() {
  if (CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 0px 1px')) return;
  const html = document.documentElement;
  const band = document.querySelector<HTMLElement>('.band');
  const paper = document.querySelector<HTMLElement>('.band-veil');
  const header = document.querySelector<HTMLElement>('.site-header');
  const verse = document.querySelector<HTMLElement>('.inscription');
  const anchor = document.querySelector<HTMLElement>('.band-anchor');
  if (!band || !paper || !anchor || !header) return;

  html.classList.add('manual-band');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
  let run = 1;
  let inscription = 1;
  let sky = 1;
  let raf = 0;
  let last = -1;
  const draw = () => {
    raf = 0;
    if (!motion.matches || quiet()) return;
    const y = Math.min(Math.max(0, scrollY), Math.max(run, inscription, sky));
    if (last === y) return;
    last = y;
    const time = `${-Math.min(1, y / run)}s`;
    band.style.setProperty('--read-time', time);
    paper.style.setProperty('--read-time', time);
    verse?.style.setProperty('--read-time', `${-Math.min(1, y / inscription)}s`);
    header.style.setProperty('--read-time', `${-Math.min(1, y / sky)}s`);
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  const measure = () => {
    const distance = parseFloat(getComputedStyle(anchor, '::before').height) || anchor.offsetHeight;
    const end = Math.max(1, html.scrollHeight - innerHeight);
    run = Math.max(1, Math.min(distance, end));
    inscription = Math.max(1, distance * 0.39);
    sky = Math.max(1, Math.min(parseFloat(getComputedStyle(anchor, '::after').height) || distance, end));
    last = -1;
    if (raf) cancelAnimationFrame(raf);
    draw();
  };
  const size = new ResizeObserver(measure);
  size.observe(document.body);
  size.observe(anchor);
  measure();
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', measure);
  motion.addEventListener('change', measure);
  document.addEventListener('ink:still', measure);
  return () => {
    if (raf) cancelAnimationFrame(raf);
    size.disconnect();
    removeEventListener('scroll', schedule);
    removeEventListener('resize', measure);
    motion.removeEventListener('change', measure);
    document.removeEventListener('ink:still', measure);
    html.classList.remove('manual-band');
    for (const element of [band, paper, verse, header]) element?.style.removeProperty('--read-time');
  };
}

/**
 * The painting and a page change. While a page is read the painting has sunk into the paper as its background (the
 * scene at reading scale, the veil up over it) and the header has its paper: all three on the page's scroll timeline
 * (styles/band.css, styles/shell.css). A page change starts wherever the old page was read to and lands at the new
 * page's top, where the painting is a band again and the header stands on its sky. So for the length of the change
 * the three are taken off the scroll's clock (html.is-lifting) and eased to what the page's top has: the painting
 * comes back up out of the paper before it travels. They are held so, and handed back once the new page is in at
 * its top (where the scroll's clock says the same). One transform and two opacities, each on its own layer.
 *
 * The scroll's own animations are switched off while this runs, not just out-ranked: Chrome goes on showing a
 * scroll-driven animation over a script's on the same property, whatever the computed style says.
 */
export function liftBand(held: boolean, ms = 380): { release(): void; cancel(): void } {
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
    // A direct dissolve already carries the old scale and paper in its
    // outgoing frame. Leave the incoming picture at its final position.
    const veil = held ? null : document.querySelector<HTMLElement>('.band-veil');
    const band = held ? null : document.querySelector<HTMLElement>('.band');
    const paper = Number(getComputedStyle(header, '::before').opacity);
    const over = veil ? Number(getComputedStyle(veil).opacity) : 0;
    const grown = band ? getComputedStyle(band).transform : 'none';
    const isGrown = grown !== 'none' && grown !== 'matrix(1, 0, 0, 1, 0, 0)';
    if (!(paper > 0.01 || over > 0.01 || isGrown)) return none;
    root.classList.add('is-lifting');
    lifts.push(header.animate([{ opacity: paper }, { opacity: 0 }], { ...opts, pseudoElement: '::before' }));
    if (veil) lifts.push(veil.animate([{ opacity: over }, { opacity: 0 }], opts));
    if (band && isGrown) lifts.push(band.animate([{ transform: grown }, { transform: 'none' }], opts));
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
