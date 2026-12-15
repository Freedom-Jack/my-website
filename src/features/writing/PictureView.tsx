'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { JournalEntry } from '@content/journal';
import { writing } from '@content/pages/writing';
import { longDate } from '@/lib/dates';
import { showPicture, EnlargeIcon, CloseIcon } from '@/components/ui/PictureFrame';
import { quiet } from '@/features/chrome/still';
import styles from './picture-view.module.css';

type Props = Pick<JournalEntry, 'date' | 'draft'> & {
  picture: NonNullable<JournalEntry['picture']>;
  line: string;
};

const words = writing.picture;
const poster = 250;
const duration = 500;

/**
 * The drawing shows the midpoint of a half-second arc. Its seams have backspin,
 * while the light stays on the upper left. Stop before the rim, mid-question.
 */
function HalfSecond({ picture }: Pick<Props, 'picture'>) {
  const [ms, setTime] = useState(poster);
  const frame = useRef(0);
  const source = picture.src;
  // Keep each paint server and clip path inside its own SVG document.
  // External <use> drops gradients on WebKit. The four fragments use
  // the very same local resource as the poster.
  const layer = { x: -195, y: -83, width: 640, height: 384 };
  const delta = (ms - poster) / duration;
  const x = 195 + delta * 304;
  const y = 83 - 122 * delta + 344 * delta * delta;
  const seconds = (ms / 1000).toFixed(2);

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {
      cancelAnimationFrame(frame.current);
      setTime(poster);
    };
    preference.addEventListener('change', stop);
    document.addEventListener('ink:still', stop);
    return () => {
      cancelAnimationFrame(frame.current);
      preference.removeEventListener('change', stop);
      document.removeEventListener('ink:still', stop);
    };
  }, []);

  function play() {
    if (quiet()) return;
    cancelAnimationFrame(frame.current);
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(duration, Math.max(0, now - start));
      setTime(Math.round(elapsed / 10) * 10);
      if (elapsed < duration) frame.current = requestAnimationFrame(tick);
    };
    tick(start);
  }

  return (
    <>
      <svg
        role="img"
        aria-label={picture.alt}
        className={styles.court}
        viewBox="0 0 640 384"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <image width="640" height="384" href={`${source}#court`} />
        <g transform={`translate(${x} ${y})`}>
          <image {...layer} href={`${source}#leather`} />
          <image {...layer} href={`${source}#stitching`} transform={`rotate(${-320 * delta})`} />
          <image {...layer} href={`${source}#highlights`} />
        </g>
      </svg>
      <div className={styles.transport}>
        <button type="button" onClick={play}>
          <svg viewBox="0 0 14 16" width="12" height="14" fill="currentColor" aria-hidden="true">
            <path d="M1 1.5Q1 0 2.5 1L13 7.3q1 .7 0 1.4L2.5 15Q1 16 1 14.5Z" />
          </svg>
          {words.play}
        </button>
        <input
          aria-label={words.moment}
          aria-valuetext={words.elapsed.replace('{time}', seconds)}
          type="range"
          min="0"
          max={duration}
          step={10}
          value={ms}
          onPointerDown={() => cancelAnimationFrame(frame.current)}
          onChange={(e) => {
            cancelAnimationFrame(frame.current);
            setTime(e.currentTarget.valueAsNumber);
          }}
        />
        <span aria-hidden="true">{seconds} s</span>
      </div>
    </>
  );
}

export function PictureView({ picture, line, date, draft }: Props) {
  const [open, setOpen] = useState(false);
  const title = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const shot = picture.src === '/images/desk/half-second.svg';
  return (
    <>
      <button
        ref={trigger}
        className={styles.expand}
        aria-haspopup="dialog"
        data-js-only
        type="button"
        onClick={() => setOpen(true)}
      >
        <EnlargeIcon />
        <span className={shot ? styles.stillLabel : undefined}>{words.enlarge}</span>
        {shot && <span className={styles.actionLabel}>{words.explore}</span>}
        <span className="visually-hidden"> {picture.caption}</span>
      </button>
      {open && (
        <dialog
          ref={showPicture}
          className={styles.viewer}
          aria-labelledby={title}
          onClose={() => {
            trigger.current?.focus({ preventScroll: true });
            setOpen(false);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <div className={styles.sheet}>
            <div className={styles.bar}>
              <span id={title}>{picture.caption}</span>
              <form method="dialog">
                <button type="submit">
                  {words.close}
                  <CloseIcon />
                </button>
              </form>
            </div>
            {shot ? (
              <HalfSecond picture={picture} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- reuse the already loaded, local original.
              <img
                className={styles.photo}
                src={picture.src}
                width={picture.width}
                height={picture.height}
                alt={picture.alt}
              />
            )}
            <div className={styles.legend}>
              <div>
                {longDate(date)}
                {draft && <> · {writing.sample}</>}
              </div>
              <blockquote>{line}</blockquote>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
