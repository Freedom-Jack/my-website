'use client';

import { type CSSProperties, type PointerEvent, useId, useRef, useState } from 'react';
import { coverActions } from '@content/actions';
import { study } from '@content/pages/shelf';
import { showPicture, EnlargeIcon, CloseIcon } from '@/components/ui/PictureFrame';
import styles from './artwork-detail.module.css';

type Point = readonly [number, number];
type Props = { name: string; slug: string; credit: string; src: string; large?: string };

// Coordinates in the uncropped, local 16:9 editions. On the launch film
// artwork the lettering itself is the detail the author wrote about.
const centers: Record<string, Point> = {
  arknights: [64, 37],
  'wuthering-waves': [20, 40],
  'azur-promilia': [63, 44],
  'grand-theft-auto-vi': [35, 19],
  'black-myth-wukong': [71, 24],
  'phantom-blade-zero': [57, 28],
  brotato: [50, 66],
  'monster-hunter-world': [39, 43],
};

const clamp = (n: number) => Math.max(0, Math.min(100, n));

// Keep the viewfinder and the enlarged print on exactly the same pixels in
// both layouts. CSS changes the frame proportions on rotation.
function Print({ name, credit, src, large, slug }: Props) {
  const focus = centers[slug] ?? [50, 50];
  const [image, setImage] = useState(large ?? src);
  const [[x, y], move] = useState<Point>(focus);
  const [whole, setWhole] = useState(false);
  const pan = useRef<{
    id: number;
    startX: number;
    startY: number;
    cx: number;
    cy: number;
    width: number;
    height: number;
  } | null>(null);
  const hint = useId();
  function point(e: { currentTarget: HTMLButtonElement; clientX: number; clientY: number }) {
    const rect = e.currentTarget.getBoundingClientRect();
    move([clamp((100 * (e.clientX - rect.left)) / rect.width), clamp((100 * (e.clientY - rect.top)) / rect.height)]);
  }
  // Pan the enlarged print directly. Measure the visible crop on pointer-down
  // so grabbing a clamped edge never jumps. The original is the keyboard control.
  function grip(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    const pane = e.currentTarget;
    const rect = pane.getBoundingClientRect();
    const image = pane.querySelector('img')!.getBoundingClientRect();
    if (!image.width || !image.height) return;
    pane.setPointerCapture(e.pointerId);
    pan.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      cx: rect.left + rect.width / 2 - image.left,
      cy: rect.top + rect.height / 2 - image.top,
      width: image.width,
      height: image.height,
    };
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    const from = pan.current;
    if (!from || e.pointerId !== from.id || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    move([
      clamp((100 * (from.cx + from.startX - e.clientX)) / from.width),
      clamp((100 * (from.cy + from.startY - e.clientY)) / from.height),
    ]);
  }
  return (
    <div className={styles.sheet} data-whole={whole || undefined}>
      <div className={styles.bar}>
        <span>{name}</span>
        <form method="dialog">
          <button type="submit">
            {study.close} <CloseIcon />
          </button>
        </form>
      </div>
      <div className={styles.pair} style={{ '--x': `${x}%`, '--y': `${y}%` } as CSSProperties}>
        <button
          type="button"
          aria-label={whole ? study.choose : study.frame}
          aria-describedby={hint}
          className={styles.original}
          onPointerDown={(e) => {
            if (whole || !e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            point(e);
          }}
          onPointerMove={(e) => {
            if (!whole && e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
          }}
          onClick={(e) => {
            if (whole) {
              if (e.detail) point(e);
              setWhole(false);
            } else if (!e.detail) move(focus);
          }}
          onKeyDown={(e) => {
            if (whole || e.metaKey || e.altKey || e.ctrlKey) return;
            const delta = (
              { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Point>
            )[e.key];
            if (!delta) return;
            e.preventDefault();
            const amount = e.shiftKey ? 1 : 5;
            // Start at the visible frame even at a clamped edge. A single
            // arrow press away from the edge should always move it.
            const frame = getComputedStyle(e.currentTarget, '::after');
            const { width, height } = e.currentTarget.getBoundingClientRect();
            const cx = (100 * (parseFloat(frame.left) + parseFloat(frame.width) / 2)) / width;
            const cy = (100 * (parseFloat(frame.top) + parseFloat(frame.height) / 2)) / height;
            move([clamp(cx + amount * delta[0]), clamp(cy + amount * delta[1])]);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized and cached artwork */}
          <img
            draggable={false}
            src={image}
            onError={image === src ? undefined : () => setImage(src)}
            width="1360"
            height="765"
            alt={coverActions.alt.replace('{name}', name)}
          />
        </button>
        <div
          className={styles.detail}
          aria-hidden="true"
          onPointerDown={grip}
          onPointerMove={drag}
          onLostPointerCapture={() => {
            pan.current = null;
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a live crop of the same local resource */}
          <img draggable={false} src={image} width="1360" height="765" alt="" />
        </div>
      </div>
      <div className={styles.legend}>
        <span>{credit}</span>
        <div className={styles.view}>
          <span id={hint}>
            {whole ? study.pick : study.hint} {!whole && <span className="visually-hidden">{study.keys}</span>}
          </span>
          <button type="button" onClick={() => setWhole(!whole)}>
            {whole ? study.inspect : study.whole}
            {whole ? (
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.55">
                <circle cx="8.5" cy="8.5" r="6" />
                <path d="m13 13 5 5M8.5 5v7M5 8.5h7" />
              </svg>
            ) : (
              <EnlargeIcon />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

type Direction = 1 | -1;
export type Browsing = {
  neighbour: (direction: Direction) => { name: string; strip?: string };
  choose: (direction: Direction) => void;
};

export function ArtworkDetail({ browse, ...props }: Props & { browse?: Browsing }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number; id: number; threshold: number } | null>(null);
  const dragged = useRef(false);
  const [edge, showEdge] = useState<Direction | null>(null);
  const peek = edge && browse?.neighbour(edge);

  // Only the open strip has adjacent covers. Keep vertical scroll, pinch zoom,
  // the separate magnifier and native taps intact. Fetch artwork on release.
  function direction(e: PointerEvent<HTMLButtonElement>): Direction | null {
    const start = touch.current;
    if (!start || e.pointerId !== start.id) return null;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (Math.abs(dx) > 10) dragged.current = true;
    if (Math.abs(dx) < Math.max(start.threshold, Math.abs(dy) * 1.4)) return null;
    return dx < 0 ? 1 : -1;
  }
  function cancel() {
    touch.current = null;
    showEdge(null);
  }
  return (
    <>
      <button
        type="button"
        ref={button}
        data-js-only
        className={styles.expand}
        aria-haspopup="dialog"
        aria-label={study.open.replace('{name}', props.name)}
        data-browse={browse ? true : undefined}
        onPointerDown={(e) => {
          if (!e.isPrimary) {
            cancel();
            return;
          }
          dragged.current = false;
          if (!browse || e.pointerType !== 'touch') return;
          touch.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            threshold: Math.max(36, e.currentTarget.clientWidth * 0.14),
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (touch.current) showEdge(direction(e));
        }}
        onPointerUp={(e) => {
          if (!touch.current) return;
          const to = direction(e);
          cancel();
          if (to) browse?.choose(to);
        }}
        onLostPointerCapture={cancel}
        onPointerCancel={cancel}
        onClick={(e) => {
          if (!dragged.current || !e.detail) setOpen(true);
        }}
      >
        <EnlargeIcon />
        {peek && (
          <span aria-hidden="true" className={styles.peek} data-side={edge === 1 ? 'right' : 'left'}>
            <span>{peek.name}</span>
            <i style={{ backgroundImage: peek.strip ? `url("${peek.strip}")` : undefined }} />
          </span>
        )}
      </button>
      {open && (
        <dialog
          ref={showPicture}
          className={styles.viewer}
          aria-label={props.name}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
          onClose={() => {
            button.current?.focus({ preventScroll: true });
            setOpen(false);
          }}
        >
          <Print {...props} />
        </dialog>
      )}
    </>
  );
}
