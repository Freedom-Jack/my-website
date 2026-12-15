// Keep the disclosure and its controls together. If they cannot all fit,
// keep the exit above the artwork within reach.
export function revealArtwork(start: Element, end = start) {
  const viewport = window.visualViewport;
  const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
  const top = Math.max(header, viewport?.offsetTop ?? 0) + 12;
  const bottom = viewport ? viewport.offsetTop + viewport.height : innerHeight;
  const room = start.getBoundingClientRect().top - top;
  const margin = Math.min(64, innerHeight * 0.09);
  const overflow = end.getBoundingClientRect().bottom - bottom + margin;
  const delta = Math.min(room, Math.max(0, overflow));
  if (Math.abs(delta) > 1) scrollBy({ top: delta, behavior: 'instant' });
}
