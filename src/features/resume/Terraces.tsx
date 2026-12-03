import type { CSSProperties } from 'react';
import { resume } from './resume';
import { drawTerraces, H, NARROW, WIDE } from './terraces-drawing';
import styles from './terraces.module.css';

/**
 * The record as terraced fields (terraces-drawing.ts draws it from content/resume.json): the hill's drawing, and
 * over it its labels, the page's own words (each role's first clause, the degree, the years), set in the page's type
 * so they stay legible at any width. A phone has its own narrower sheet, its terraces standing taller, with the years
 * only: the names are in the rows right under it. It draws itself in once, then rests; where nothing may move it is
 * simply there.
 *
 * A picture of what the rows under it say, so it is hidden from assistive technology (the rows are the record)
 * and from paper (the PDF stays the plain document).
 */
export function Terraces() {
  return (
    <div className={`row ${styles.terraces}`} aria-hidden="true">
      <Sheet width={WIDE} className={styles.wide} />
      <Sheet width={NARROW} className={styles.narrow} names={false} />
    </div>
  );
}

const time = (at: number, t?: number) => ({ '--at': `${at}ms`, ...(t ? { '--t': `${t}ms` } : {}) }) as CSSProperties;

function Sheet({ width, className, names = true }: { width: number; className: string; names?: boolean }) {
  const { marks, labels, top, ground, mist } = drawTerraces(resume, width);
  const id = (name: string) => `terraces-${name}-${width}`;
  return (
    <div className={`${styles.figure} ${className}`}>
      <svg className={styles.hill} viewBox={`0 0 ${width} ${H}`} focusable="false">
        <defs>
          <linearGradient id={id('wash')} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={ground}>
            <stop offset="0" stopColor="#2e79b0" stopOpacity="0.2" />
            <stop offset="0.55" stopColor="#2e79b0" stopOpacity="0.09" />
            <stop offset="1" stopColor="#2e79b0" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id={id('mist')} x1="0" y1="0" x2="1" y2="0">
            <stop offset={`${(mist - 1) / 100}`} stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={id('mask')} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={H}>
            <rect width={width} height={H} fill={`url(#${id('mist')})`} />
          </mask>
        </defs>
        <g mask={`url(#${id('mask')})`}>
          {marks.map((m, i) => (
            <path
              key={i}
              className={styles[m.kind]}
              style={time(m.at, m.t)}
              d={m.d}
              fill={m.fill ?? 'none'}
              stroke={m.stroke}
              strokeWidth={m.width}
              strokeLinecap={m.stroke ? 'round' : undefined}
              strokeLinejoin={m.stroke ? 'round' : undefined}
              opacity={m.opacity}
              pathLength={m.kind === 'draw' ? 1 : undefined}
            />
          ))}
        </g>
      </svg>
      {labels
        .filter((l) => names || l.kind === 'year')
        .map((l) => (
          <span
            key={`${l.kind}-${l.text}`}
            className={[
              styles.label,
              styles[l.kind],
              l.back ? styles.back : '',
              l.kind === 'year' && Number(l.text) % 2 ? styles.alt : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{ left: `${l.x}%`, top: `${l.y}%`, ...time(l.at) }}
          >
            {l.text}
          </span>
        ))}
    </div>
  );
}
