import type { ReactNode } from 'react';
import { resumePage } from '@content/pages/resume';
import { site } from '@content/site';
import { Opening } from '@/components/page/Opening';
import { PageMain } from '@/components/page/PageMain';
import { longDate, monthYear, shortMonthYear } from '@/lib/dates';
import { Inline } from '@/lib/inline';
import { fillTokens } from '@/lib/typography';
import { bareUrl, resume } from './resume';
import { PrintResume } from './PrintResume';
import styles from './resume.module.css';
import { Terraces } from './Terraces';

function Dates({ start, end }: { start: string; end?: string | undefined }) {
  return (
    <>
      <span className="nowrap">
        <time dateTime={start}>{shortMonthYear(start)}</time> –
      </span>{' '}
      <span className="nowrap">{end ? <time dateTime={end}>{shortMonthYear(end)}</time> : resumePage.present}</span>
    </>
  );
}

const year = (iso: string) => iso.slice(0, 4);

/** The record's counts, inked: a percentage (with its "~" or its "+"), a count with its "+", a "≥" bound, a figure
 *  in ms, TB or FPS. Only the results; years, dates and plain counts stay in the line's own ink. */
const FIGURE = /(?<![\w.,])(?:≥\s?\d+(?:\.\d+)?%?|~?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s?%\+?|\+|\s?(?:ms|TB|FPS)\b))/g;

/** A highlight that opens on an award ("CGI Impact Award 2026: …") carries the award's mark, as the terraces do. */
const AWARD = /^CGI Impact Award (\d{4}):/;

/** A projection is read with its qualifier, never highlighted like a measured result. */
function highlight(text: string) {
  const line = fillTokens(text);
  const figures = /\bprojected\b/i.test(line) ? line : line.replace(FIGURE, '**$&**');
  return figures.replace(AWARD, '**$&**');
}

/** Preserve the full title, including the separator on paper. */
function Position({ title, start }: { title: string; start: string }) {
  const split = title.indexOf(' | ');
  return (
    <h3 id={`cv-role-${start}`} tabIndex={-1}>
      {split < 0 ? title : title.slice(0, split)}
      {split >= 0 && (
        <span className={styles.secondary}>
          <span className={styles.divider}> | </span>
          {title.slice(split + 3)}
        </span>
      )}
    </h3>
  );
}

function ReturnLink({ step }: { step: string }) {
  return (
    <a href={`#step-${step}`} className={styles.back}>
      {resumePage.returnToTimeline}
    </a>
  );
}

function Section({
  id,
  name,
  action,
  children,
  className,
}: {
  id: string;
  name: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className} aria-labelledby={id}>
      <div className="section-rule">
        <h2 className="section-name" id={id} tabIndex={-1}>
          {name}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ResumePage() {
  const r = resume;
  const t = resumePage;
  const host = new URL(site.url).host;
  const updated = (
    <>
      {t.updated}{' '}
      <time dateTime={r.meta.lastModified}>
        {r.meta.lastModified.length === 10 ? longDate(r.meta.lastModified) : monthYear(r.meta.lastModified)}
      </time>
    </>
  );

  return (
    <PageMain page="resume" className={styles.page} printName={false}>
      <article className={`folio ${styles.cv}`} aria-labelledby="cv-name">
        {/* The place's name opens the page as on the other five; on paper it is left out, and his name and the
            line of addresses under it are the letterhead, as before. */}
        <Opening
          id="cv-title"
          name={t.title}
          className={styles.opening}
          line={[
            <span key="name" className={styles.who}>
              <span id="cv-name" className={styles.name}>
                {r.basics.name}
              </span>
              {r.work[0]?.position.split(' | ')[0] !== r.basics.label && (
                <span className={styles.label}>{r.basics.label}</span>
              )}
            </span>,
            <a key="email" href={`mailto:${r.basics.email}`}>
              {r.basics.email}
            </a>,
          ]}
          ways={
            <>
              {r.basics.profiles.map((p) => (
                <a className={styles.paper} key={p.network} href={p.url}>
                  {bareUrl(p.url)}
                </a>
              ))}
              <span className={styles.paper}>{host}</span>
              <a className={styles.pdf} href={t.pdfHref}>
                {t.pdf}
              </a>
              <PrintResume label={t.print} />
            </>
          }
        />

        {/* Start with the current role. The full timeline follows the summary, out of the way of the dated record. */}
        <div className={styles.record}>
          <Section
            id="cv-exp-title"
            name={t.sections.experience}
            className={styles.experience}
            action={
              <a className={styles.timeline} href="#cv-timeline">
                {t.timeline}
              </a>
            }
          >
            {r.work.map((w, i) => (
              <div className={styles.entry} key={w.startDate}>
                <p className={styles.date}>
                  <Dates start={w.startDate} end={w.endDate} />
                </p>
                <Position title={w.position} start={w.startDate} />
                <p className={styles.org}>{w.name}</p>
                <ul className={styles.points} role="list">
                  {w.highlights.map((h) => {
                    const award = h.match(AWARD)?.[1];
                    return (
                      <li
                        key={h}
                        className={award && styles.award}
                        id={award && `cv-award-${award}`}
                        tabIndex={award ? -1 : undefined}
                      >
                        <Inline text={highlight(h)} />
                      </li>
                    );
                  })}
                </ul>
                {i > 0 && <ReturnLink step={w.startDate} />}
              </div>
            ))}
          </Section>

          <section className={styles.summary} aria-labelledby="cv-summary-title">
            <h2 id="cv-summary-title">{t.sections.summary}</h2>
            <p>
              <Inline text={r.basics.summary} />
            </p>
          </section>
          <Terraces />

          <Section id="cv-skills-title" name={t.sections.skills}>
            <dl>
              {r.skills.map((s) => (
                <div key={s.name}>
                  <dt>{s.name}</dt>
                  <dd>{s.keywords.join(', ')}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>

        <Section
          id="cv-edu-title"
          name={t.sections.education}
          action={r.education.length > 0 && <ReturnLink step="study" />}
        >
          {r.education.map((e) => (
            <div className={styles.entry} key={e.institution}>
              <p className={styles.date}>
                <time dateTime={year(e.startDate)}>{year(e.startDate)}</time> –{' '}
                <time dateTime={year(e.endDate)}>{year(e.endDate)}</time>
              </p>
              <h3>{e.degree}</h3>
              <p className={styles.org}>{e.institution}</p>
              {e.score || e.honors?.length ? (
                <p className={styles.honours}>
                  {[...(e.score ? [t.gpa.replace('{score}', e.score)] : []), ...(e.honors ?? [])].join('; ')}
                </p>
              ) : null}
            </div>
          ))}
        </Section>

        <Section id="cv-certs-title" name={t.sections.certifications}>
          <ul className={styles.certs} role="list">
            {r.certificates.map((c) => (
              <li key={c.name}>
                <time dateTime={c.date}>{year(c.date)}</time> {c.name}
              </li>
            ))}
          </ul>
        </Section>

        <footer className={styles.foot}>
          <p>
            {updated}
            <span className={styles.paper}> · {host}/resume/</span>
          </p>
          {r.basics.profiles.map((p) => (
            <a key={p.network} href={p.url}>
              {p.network}
            </a>
          ))}
          <a href="/resume.json" type="application/json" download>
            {t.json}
          </a>
        </footer>
      </article>
    </PageMain>
  );
}
