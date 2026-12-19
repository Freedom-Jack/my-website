/**
 * THE RIVER ON WORK is the painting's own: the river town in the band at the page's top, and behind the page as it
 * is read. Each open project has its own view of that waterfront. The first project's is the Work place exactly as
 * the page opens on it; each next one lies a little further east along the town, and going from one project to the
 * next is a short ride there: the painting glides with the stroke (features/landscape/ride.ts).
 *
 * A view is counted as a share of the reach the page may look along its place (styles/band.css --ride-reach: by
 * the window, so that the far end is still a picture of the town, its bridge in it): 0 is the place's own view, 1
 * the far end. A position along the names is counted as the scroll's law counts places
 * (features/navigation/scroll-law.ts): a whole number is a project, the first 0. Pure: no DOM.
 */

/** Up to four projects lie a third of the reach apart; more share it out, so the last one's view is its far end. */
export const step = (count: number) => (count < 2 ? 0 : 1 / Math.max(3, count - 1));

/**
 * Where the painting looks with the stroke at `at`, as a share of the reach. Between two names it is between
 * their views; past the last name it gives a little further with the stroke; it never looks west of the place's
 * own view (nothing is painted there for this page).
 */
export function view(at: number, count: number): number {
  if (!Number.isFinite(at) || count < 2) return 0;
  return Math.max(0, at) * step(count);
}
