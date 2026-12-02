/**
 * The mark after a way on: a chevron cut by the brush, two flicks that meet in a point, pressed where they meet and
 * thinning as they leave. No shaft, and the same mark whether the way stays on the site or leaves it. Decorative.
 * It is as tall as the capitals it follows (prose.css .arrow: its size is its font-size); taken (under the pointer,
 * or focused) it moves on a little (--arrow-run).
 */
export function Arrow({ className = 'arrow' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 13 16" aria-hidden="true" focusable="false">
      <path d="M2.2 2.2C5.6 3.9 8.8 5.9 11.6 8 8.8 10.3 5.8 12.4 2.6 14.1 4.8 12.1 6.7 10 7.9 8.05 6.6 6.1 4.6 4.1 2.2 2.2Z" />
    </svg>
  );
}
