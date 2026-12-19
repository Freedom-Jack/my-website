'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useId,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { illustrations as words } from '@content/actions';
import type { DrawingNotes, WindowOnPaper } from '@content/projects/selection';
import { quiet } from '@/features/chrome/still';
import { onPaper } from './paper';
import type { Figure } from './source';
import styles from './projects.module.css';

let turn = 0;

function outline(area: WindowOnPaper) {
  if (typeof area === 'string') return area;
  const { radius: r, dots } = area;
  return dots.map(([x, y]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join('');
}

type KeyProps = {
  notes: DrawingNotes;
  replay: boolean;
  title: string;
  caption: string;
  selected: number | null;
  choose: (index: number | null, target?: HTMLButtonElement) => void;
};

// Recount the marks from the very same snapshot, leaving every button where it
// was. The 47 without a result never enter the denominator on the left.
function Outcomes({ notes, selected }: { notes: DrawingNotes; selected: number }) {
  const runs = notes.labels.map(([, , , { area }]) => (typeof area === 'string' ? [] : area.dots));
  const at = (row: number, i: number): [number, number] => {
    if (row === 0) return [150 + i * 114, 165];
    if (row === 1) return [703 + (i % 6) * 38, 147 + Math.floor(i / 6) * 39];
    return [row === 2 ? 60 + i * 67 : 446 + i * 69, 369];
  };
  return (
    <>
      <span className={styles.measured}>{notes.measured}</span>
      <svg viewBox="0 0 960 540" focusable="false" aria-hidden="true" className={styles.tally}>
        <path
          className={styles.pen}
          vectorEffect="non-scaling-stroke"
          d="M146 97q-3 14 0 27 M715 95q3 21 32 27 M151 443q-3-26 20-34 M509 445q2-21 3-36 M647 133q-3 163 2 317 M54 269q48-3 113 0 M466 270q82-3 118 1"
        />
        {runs.map((dots, row) => (
          <g key={row} data-outcome={row} className={row === selected ? styles.chosen : undefined}>
            {dots.map(([oldX, oldY], i) => {
              const [x, y] = at(row, i);
              const jitter = ((i * 13 + row * 7) % 9) - 4;
              return (
                <g
                  key={i}
                  transform={`translate(${x + jitter * 0.45} ${y + jitter * 0.74})`}
                  style={{ '--from-dot': `translate(${oldX - x}px, ${oldY - y}px)` } as CSSProperties}
                >
                  <g className={styles.mark}>
                    <g transform={`rotate(${jitter * 2})`}>
                      {row === 1 ? (
                        <circle cx="0" cy="0" r={6 + (i % 3) * 0.3} fill="currentColor" stroke="none" />
                      ) : (
                        <>
                          <path
                            d="M-21 0C-21-14-12-22 1-22C14-22 22-12 22 0C22 13 12 21 0 21C-13 21-21 14-21 0Z"
                            strokeWidth="3"
                            fill={row === 3 ? 'currentColor' : 'none'}
                          />
                          {row === 2 && (
                            <path d="M-20 6Q-1-1 20-7C25 7 13 21 0 21Q-16 21-20 6Z" fill="currentColor" stroke="none" />
                          )}
                        </>
                      )}
                    </g>
                  </g>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </>
  );
}

/** One tab stop per diagram. The drawing, dates and caption all come from
 * the same edition. A dry brush isolates the evidence without repainting it. */
function Notes({ notes, replay, title, caption, selected, choose }: KeyProps) {
  const [cursor, setCursor] = useState(selected ?? 0);
  const [preview, setPreview] = useState<number | null>(null);
  const [sorting, setSorting] = useState(false);
  const hint = useId();
  const lit = selected ?? preview;
  const area = lit == null ? null : notes.labels[lit]?.[3].area;
  const counting = !!notes.measured && selected !== null;
  const contour = !counting && area && outline(area);

  function navigate(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const count = notes.labels.length;
    let to = index;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        to = (index + 1) % count;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        to = (index + count - 1) % count;
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = count - 1;
        break;
      case 'Escape':
        setPreview(null);
        choose(null);
        return;
      default:
        return;
    }
    e.preventDefault();
    const next = e.currentTarget.parentElement?.querySelectorAll('button')[to];
    if (!next) return;
    next.focus();
    if (selected !== null) choose(to, next);
  }

  return (
    <div
      role="toolbar"
      aria-label={words.details.replace('{name}', title)}
      aria-describedby={hint}
      className={styles.notes}
      data-js-only
      data-results={counting || undefined}
      data-sort={(counting && sorting) || undefined}
      data-replay={replay || undefined}
      style={replay ? { animationDelay: `${notes.duration}ms` } : undefined}
    >
      <span className="visually-hidden" id={hint}>
        {words.hint}
      </span>
      {counting ? (
        <Outcomes notes={notes} selected={selected} />
      ) : (
        <svg viewBox="0 0 960 540" focusable="false" aria-hidden="true">
          {contour && (
            <>
              <path d={`M0 0H960V540H0Z ${contour}`} className={styles.wash} fillRule="evenodd" />
              <path d={contour} className={styles.rubric} vectorEffect="non-scaling-stroke" />
            </>
          )}
          <path d={notes.leaders} vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {notes.labels.map(([label, x, y, , align], i) => (
        <button
          key={label}
          type="button"
          tabIndex={cursor === i ? 0 : -1}
          aria-pressed={selected === i}
          aria-controls={caption}
          data-align={align}
          style={{ left: `${(x / 960) * 100}%`, top: `clamp(1.375rem, ${(y / 540) * 100}%, 100% - 1.375rem)` }}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setPreview(i);
          }}
          onPointerLeave={() => setPreview(null)}
          onFocus={(e) => {
            setCursor(i);
            if (e.currentTarget.matches(':focus-visible')) setPreview(i);
          }}
          onBlur={() => setPreview(null)}
          onKeyDown={(e) => navigate(e, i)}
          onClick={(e) => {
            setCursor(i);
            setPreview(null);
            if (notes.measured && selected === null) setSorting(!quiet());
            choose(selected === i ? null : i, e.currentTarget);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/**
 * Show the measured result first. Replay only on request and only inside
 * the illustration. A new image resource restarts an SVG's own timeline.
 */
type Props = { figure: Figure; title: string; notes?: DrawingNotes; besideAnswer?: boolean };
export function ProjectFigure({ figure, title, notes, besideAnswer }: Props) {
  const caption = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const labelButton = useRef<HTMLButtonElement | null>(null);
  // Navigation restores the index before a lazy image necessarily exists.
  // Do not replay a click, steal focus or advance the scroll on history travel.
  const again = useRef<(() => void) | null>(null);
  const register = useCallback(
    (plate: HTMLElement | null) => {
      if (!plate || besideAnswer) return;
      // The leaf this drawing stands on has just been opened by the reader's hand (features/projects/Moorings):
      // it inks itself in once, as Replay does.
      const draw = () => again.current?.();
      const restore = (e: Event) => {
        const index = (e as CustomEvent<number>).detail;
        if (!notes || !Number.isInteger(index) || !notes.labels[index]) return;
        labelButton.current = null;
        setSelected(index);
      };
      plate.addEventListener('ink:draw-plate', draw);
      plate.addEventListener('ink:restore-plate', restore);
      return () => {
        plate.removeEventListener('ink:draw-plate', draw);
        plate.removeEventListener('ink:restore-plate', restore);
      };
    },
    [notes, besideAnswer],
  );
  function choose(index: number | null, target?: HTMLButtonElement) {
    setSelected(index);
    if (target) labelButton.current = target;
  }
  const [moving, setMoving] = useState<string | null>(null);
  const [film, setFilm] = useState(false);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const drawing = useRef('');
  const canPlay = figure.kind === 'film' || !!figure.moving;
  const src = moving ?? figure.still;
  const [ready, setReady] = useState<string | null>(null);
  // The server's still may already be in the browser cache at hydration.
  const markReady = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth > 0) setReady(image.getAttribute('src'));
  }, []);

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {
      if (quiet()) {
        request.current?.abort();
        setMoving(null);
        setFilm(false);
      }
    };
    preference.addEventListener('change', stop);
    document.addEventListener('ink:still', stop);
    return () => {
      request.current?.abort();
      preference.removeEventListener('change', stop);
      document.removeEventListener('ink:still', stop);
    };
  }, []);

  async function play() {
    if (quiet()) return;
    setFailed(false);
    setSelected(null);
    if (figure.kind === 'film') {
      setFilm(!film);
      return;
    }
    if (!figure.moving) return;
    request.current?.abort();
    const ctrl = new AbortController();
    request.current = ctrl;
    try {
      if (!drawing.current) {
        const response = await fetch(figure.moving, { signal: ctrl.signal });
        if (!response.ok) throw new Error('Drawing unavailable');
        drawing.current = onPaper(await response.text());
      }
      if (!ctrl.signal.aborted && !quiet()) {
        const xml = `${drawing.current}<!--${++turn}-->`;
        setMoving(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`);
      }
    } catch {
      if (!ctrl.signal.aborted) setFailed(true);
    }
  }
  useEffect(() => {
    again.current = figure.kind === 'film' ? null : play;
  });
  const detail = notes && ready === src && selected !== null ? notes.labels[selected]?.[3].text : undefined;
  // A tap near the fold should bring its explanation into view, without
  // scrolling a label away or centring an already readable diagram.
  useLayoutEffect(() => {
    if (!detail) return;
    const label = labelButton.current;
    const note = document.getElementById(caption);
    if (!label || !note) return;
    const viewport = window.visualViewport;
    const bottom = viewport ? viewport.offsetTop + viewport.height : innerHeight;
    const extra = note.getBoundingClientRect().bottom + 18 - bottom;
    if (extra <= 0) return;
    const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    const room = label.getBoundingClientRect().top - Math.max(header, viewport?.offsetTop ?? 0) - 8;
    if (room > 0) scrollBy({ top: Math.min(extra, room), behavior: 'instant' });
  }, [detail, caption]);

  const label = figure.kind === 'film' ? (film ? words.stop : words.play) : words.replay;
  return (
    <figure
      className={besideAnswer ? `${styles.plate} ${styles.answer}` : styles.plate}
      ref={register}
      data-reading-plate={notes && !besideAnswer ? figure.still : undefined}
      data-reading-index={besideAnswer ? undefined : (selected ?? undefined)}
    >
      <div className={styles.art} data-drawing={figure.kind === 'drawing' || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the showcase already supplies a sized, local still */}
        <img
          ref={notes ? markReady : undefined}
          src={src}
          width={figure.width}
          height={figure.height}
          loading="lazy"
          decoding="async"
          alt={figure.alt}
          onLoad={notes ? (event) => markReady(event.currentTarget) : undefined}
          onError={() => {
            setReady(null);
            if (moving) {
              drawing.current = '';
              setMoving(null);
              setFailed(true);
            }
          }}
        />
        {notes && ready === src && (
          <Notes notes={notes} replay={!!moving} selected={selected} title={title} caption={caption} choose={choose} />
        )}
        {film && (
          <video
            muted
            autoPlay
            playsInline
            preload="auto"
            aria-hidden="true"
            onEnded={() => setFilm(false)}
            onError={() => {
              setFilm(false);
              setFailed(true);
            }}
          >
            {figure.films.map((file) => (
              <source key={file.src} {...file} />
            ))}
          </video>
        )}
      </div>
      <figcaption data-empty={(besideAnswer && !detail) || undefined}>
        <span className={styles.key} data-detail={detail ? '' : undefined}>
          <span className={styles.caption} id={caption} aria-live="polite" aria-atomic="true">
            {!besideAnswer && <span className={styles.overview}>{figure.caption}</span>}
            {detail && <span className={styles.detail}>{detail}</span>}
          </span>
          {detail && (
            <button
              type="button"
              className={styles.clear}
              aria-label={besideAnswer ? words.clear : words.restore}
              onClick={(event) => {
                const target =
                  labelButton.current ??
                  event.currentTarget.closest('figure')?.querySelector<HTMLButtonElement>('button[aria-pressed=true]');
                setSelected(null);
                target?.focus({ preventScroll: true });
              }}
            >
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 16 16"
                stroke="currentColor"
                strokeWidth="1.6"
                fill="none"
              >
                <path d="M2 2l12 12M14 2L2 14" />
              </svg>
            </button>
          )}
          {failed && <span role="status"> {words.unavailable}</span>}
        </span>
        {canPlay && !besideAnswer && (
          <button
            className={styles.replay}
            data-js-only
            type="button"
            aria-label={words.label.replace('{action}', label).replace('{name}', title)}
            onClick={play}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d="M4 11a8 8 0 1 1 2 6M4 5v6h6" />
            </svg>
            {label}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
