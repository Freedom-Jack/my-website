/**
 * The mark after a way on: a plain arrow, drawn at the weight of the letters it follows and as tall as their
 * x-height (prose.css .arrow: its size is its font-size). It is the one drawing of an arrow on the site: a link that
 * stands alone carries it after its words; a link in a sentence and a row of a list carry none. A way that leaves
 * the site turns it up and out (`arrow arrow--out`). Decorative. Taken (under the pointer, or focused) it moves on a
 * little, the way it points (--arrow-run).
 */
export function Arrow({ className = 'arrow' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M2.5 8h10.4M8.6 3.7 12.9 8l-4.3 4.3" />
    </svg>
  );
}
