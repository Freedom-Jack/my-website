/**
 * A note's view of the lake on its link preview (card/card.tsx): the window on Writing's still
 * (public/scenes/band/writing-wide-a, 1966 × 1481 at 2x). Each number looks a little further along the shore, the
 * pavilion always in view.
 */
/** the window's centre along the still, by number (in the still's pixels) */
const LOOK = [1520, 1430, 1610, 1480, 1570] as const;
/** the window's centre down the still: the waterline under the peaks */
const CY = 720;

export function lakeCentre(n: number): { cx: number; cy: number } {
  return { cx: LOOK[(n - 1) % LOOK.length]!, cy: CY };
}
