import type { Place } from '@/features/landscape/places';
import type { LandscapeHandle } from '@/features/landscape/types';
import { quiet } from '@/features/chrome/still';
import { cssTime } from '@/lib/css-time';

const token = (name: string, fallback: number) => cssTime(name, fallback, document.documentElement) || fallback;

type Where = Pick<Place, 'stretch' | 'distance' | 'presence'>;

/** A live pan is for neighbouring places at the top of the page. A second press
 * can arrive while the camera is still catching up. Longer jumps use flight.ts. */
export function travel(land: LandscapeHandle | null, to: Where, { back = false }: { back?: boolean } = {}) {
  if (!land || quiet()) return;
  let far = 0;
  try {
    far = Math.max(0, Math.abs(to.stretch - Math.round(Number(land.stats().stretch) || 0)) - 1);
  } catch {
    far = 0;
  }
  const duration = (back ? token('--dur-route-back-pan', 400) : token('--dur-route-pan', 600)) + 120 * far;
  void land.panTo(to.stretch, {
    duration,
    ease: 'cubic-out',
    distance: to.distance,
    presence: to.presence,
    cloud: false,
  });
}

/** The quiet form: the painting simply is at the new stretch (at the swap). */
export function cut(land: LandscapeHandle | null, to: Where) {
  void land?.panTo(to.stretch, { duration: 0, distance: to.distance, presence: to.presence });
}
