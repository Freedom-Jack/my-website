import type { CSSProperties } from 'react';
import { resumePage } from '@content/pages/resume';
import { shortMonthYear } from '@/lib/dates';
import { resume } from './resume';
import { AXIS, drawTerraces, H } from './terraces-drawing';
import { terraceImage } from './terraces-svg';
import styles from './terraces.module.css';

const position = ({ x, y }: { x: number; y: number }) =>
  ({ '--x': `${x.toFixed(3)}%`, '--rise': (1 - y / 100).toFixed(4) }) as CSSProperties;

const date = (iso: string) => (iso.length === 4 ? iso : shortMonthYear(iso));

/** The hill is also a same-document index. Keep each step available to touch and keyboard,
 * including before hydration. On paper the dated record carries all the information. */
export function Terraces() {
  const drawing = drawTerraces(resume);
  const { dots, labels, width } = drawing;
  const { version } = terraceImage(drawing);
  const t = resumePage;
  const today = dots.find((dot) => dot.current);
  return (
    <figure className={styles.figure} aria-labelledby="cv-timeline">
      <figcaption className="section-rule">
        <h2 className="section-name" id="cv-timeline" tabIndex={-1}>
          {t.timeline}
        </h2>
        {today && <span className={styles.now}>{t.present}</span>}
      </figcaption>
      <div className={styles.plot} style={{ '--axis': (1 - AXIS / H).toFixed(4) } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static vector with its own viewBox and version */}
        <img
          className={styles.hill}
          src={`/resume/terraces.svg?v=${version}`}
          width={width}
          height={H}
          fetchPriority="low"
          alt=""
        />
        {today && <span aria-hidden className={styles.today} style={position(today)} />}
        {resume.awards.length > 0 && (
          <div className={styles.key}>
            <span>{t.award}</span>
            {resume.awards.map(({ date, title, note }, i) => {
              const year = date.slice(0, 4);
              const dot = dots[i];
              return (
                <a key={date} href={`#cv-award-${year}`}>
                  {dot && <span aria-hidden className={styles.dot} style={position(dot)} />}
                  <span className="visually-hidden">{title} </span>
                  <time dateTime={date}>{year}</time> {note && <span>{note}</span>}
                </a>
              );
            })}
          </div>
        )}
        {labels.toReversed().map((l) => {
          if (l.kind === 'year')
            return (
              <span
                aria-hidden
                key={l.text}
                className={l.minor ? `${styles.year} ${styles.minor}` : styles.year}
                style={position(l)}
              >
                {l.text}
              </span>
            );
          const study = l.kind === 'study';
          const id = study ? 'study' : l.startDate;
          return (
            <span
              key={id}
              style={
                {
                  ...position(l),
                  '--from': `${l.from.toFixed(3)}%`,
                  '--to': `${l.to.toFixed(3)}%`,
                } as CSSProperties
              }
            >
              <a
                id={`step-${id}`}
                href={study ? '#cv-edu-title' : `#cv-role-${l.startDate}`}
                aria-describedby={`period-${id}`}
                className={`${styles.step} ${styles[l.kind]} ${l.back ? styles.back : ''}`}
              >
                {l.text}
              </a>
              <span className={styles.period} id={`period-${id}`}>
                <span>
                  {date(l.startDate)} – {l.endDate ? date(l.endDate) : t.present}
                </span>
              </span>
            </span>
          );
        })}
      </div>
    </figure>
  );
}
