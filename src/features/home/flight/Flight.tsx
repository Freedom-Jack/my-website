import type { CSSProperties } from 'react';
import { home } from '@content/pages/home';
import manifest from '../../../../public/scenes/band/manifest.json';
import { bandFile } from '@/features/landscape/band-files';
import styles from '../home.module.css';

/**
 * Home's sword flight: his own mountain, the band's two pictures of it side by side, and on it a small cultivator on
 * a flying sword the visitor steers; the motes of light take the cultivator up the realms (`content/pages/home.ts`
 * `flight`).
 *
 * Plain markup, and no script of its own: FlightHost (the root layout) finds it by `data-flight` and brings the
 * flight (the ink-arcade package's `flight`, one small chunk) once the visitor has moved and it is near the window;
 * this markup is that package's contract (its README). As served it is the
 * painting itself, the band's first picture (already fetched for the band, so it costs nothing), cut where the
 * flight will begin. `data-flight` says where it stands: `wait` (as served), `on`, `off` (it cannot run here: the
 * painting stays). `data-wide` and `data-phone` carry each picture of the stretch, for wide windows and for phones:
 * its files (1x, 2x) and where it lies along the scroll, in window widths of the cut. What only a script can do (the
 * realms, the hint, the buttons) is `data-js-only`.
 */
interface Part {
  files: string[];
  x: number;
  w: number;
}
const STILL = (
  manifest as unknown as { stills: { home: { wide: Record<'a' | 'b', Part>; phone: Record<'a' | 'b', Part> } } }
).stills.home;
const parts = (set: Record<'a' | 'b', Part>) =>
  JSON.stringify([set.a, set.b].map((p) => [p.files.map(bandFile), p.x, p.w]));

export function Flight() {
  const { flight } = home;
  const at = (f: string) => `url("${bandFile(f)}")`;
  return (
    <figure
      className={styles.flight}
      data-flight="wait"
      data-wide={parts(STILL.wide)}
      data-phone={parts(STILL.phone)}
      data-words={JSON.stringify({ realms: flight.realms, trial: flight.trial, ascended: flight.ascended })}
    >
      {/* (the invitation, read first; it stands under the painting to fly in: home.module.css) */}
      <figcaption className={styles.flightCaption}>
        <p>
          {flight.caption}{' '}
          <span className={styles.flightHint} data-js-only="" data-hint-touch={flight.hintTouch}>
            {flight.hint}
          </span>
        </p>
      </figcaption>
      <div
        className={styles.flightStage}
        style={
          {
            '--f-1x': at(STILL.wide.a.files[0]!),
            '--f-2x': at(STILL.wide.a.files[1] ?? STILL.wide.a.files[0]!),
            '--f-phone': at(STILL.phone.a.files[0]!),
          } as CSSProperties
        }
      >
        <canvas className={styles.flightCanvas} role="img" aria-label={flight.label} />
        <div className={styles.flightHud} data-js-only="">
          <span className="label" data-realm="" aria-live="polite">
            {flight.realms[0]}
          </span>
          <span className={styles.flightMeter} aria-hidden="true">
            <i data-meter="" />
          </span>
        </div>
        <p className={styles.flightBurst} data-burst="" aria-hidden="true" />
        <button type="button" className={`btn ${styles.flightStart}`} data-fly-start="" data-js-only="">
          {flight.start}
        </button>
        <button type="button" className={`btn btn--ghost ${styles.flightLand}`} data-fly-land="" data-js-only="">
          {flight.land}
        </button>
        <button type="button" className={`btn ${styles.flightAgain}`} data-fly-again="" data-js-only="">
          {flight.again}
        </button>
      </div>
    </figure>
  );
}
