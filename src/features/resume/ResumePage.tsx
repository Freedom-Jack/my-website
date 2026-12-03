import type { ReactNode } from 'react';
import { resumePage } from '@content/pages/resume';
import { site } from '@content/site';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { longDate, monthYear, shortMonthYear } from '@/lib/dates';
import { Inline } from '@/lib/inline';
import { fillTokens } from '@/lib/typography';
import { bareUrl, resume } from './resume';
import type { Resume } from './schema';
import styles from './resume.module.css';
import { Terraces } from './Terraces';

/**
 * The Résumé (/resume/): the terraced fields. Jack's own résumé (content/resume.json follows his career-kit
 * résumé word for word), set as a page in his résumé's own order: Summary, Technical Skills, Experience (each
 * employer once, its roles stacked under it, newest first), Education, Certifications.
 *
 * The place's name is inscribed in the painting's sky. Under the mist, the letterhead as his résumé has it: his name
 * (the page's h1), the email and the two profiles; at the right his PDF (the career-kit résumé's own, linked where
 * it lives), the JSON and "Updated". Then the terraces, his record drawn (Terraces.tsx), and the sections: each
 * a ruled block, its name in the rail at the left, what it holds beside it.
 *
 * Printed, the page is the plain document: no painting, no drawing, black on white, at most two pages; the
 * addresses a reader of paper needs (the profiles', the site's) and one closing line are printed in place of what
 * only a screen can use. No phone number, ever: the schema refuses one (features/resume/schema.ts).
 */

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
const counted = (text: string) => fillTokens(text).replace(FIGURE, '**$&**');

/** A highlight that opens on an award ("CGI Impact Award 2026: …") carries the award's mark, as the terraces do. */
const AWARD = /^CGI Impact Award \d{4}:/;

type Role = Resume['work'][number];

/** The roles under each employer, in the record's order (his résumé names an employer once). */
function byEmployer(work: Role[]) {
  const out: { name: string; roles: Role[] }[] = [];
  for (const w of work) {
    const last = out[out.length - 1];
    if (last && last.name === w.name) last.roles.push(w);
    else out.push({ name: w.name, roles: [w] });
  }
  return out;
}

/** A section: a rule over it, its name in the rail, what it holds beside it. */
function Section({
  id,
  name,
  className,
  children,
}: {
  id: string;
  name: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`row ${styles.sec} ${className ?? ''}`} aria-labelledby={id}>
      <h2 className={styles.secName} id={id}>
        {name}
      </h2>
      <div className={styles.body}>{children}</div>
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
      <Inscription>
        <p className="title">{t.title}</p>
      </Inscription>

      <article className={styles.cv} aria-labelledby="cv-name">
        {/* the letterhead, as his résumé has it */}
        <header className={`row sec--first ${styles.head}`}>
          <div className={styles.who}>
            <h1 className={`title title--long ${styles.name}`} id="cv-name">
              {r.basics.name}
            </h1>
            {/* No phone number and no city: never on the public résumé (AGENTS.md, hard rules). */}
            <ul className={`rec ${styles.dots} ${styles.facts}`} role="list">
              <li>
                <a href={`mailto:${r.basics.email}`}>{r.basics.email}</a>
              </li>
              {r.basics.profiles.map((p) => (
                <li className={styles.profile} key={p.network}>
                  <a href={p.url}>
                    <span className={styles.onScreen}>{p.network}</span>
                    <span className={styles.inPrint}>{bareUrl(p.url)}</span>
                  </a>
                </li>
              ))}
              {/* (paper only: on screen the reader is already here) */}
              <li className={styles.inPrint}>
                <a href={`${site.url}/`}>{host}</a>
              </li>
            </ul>
          </div>
          <div className={styles.side}>
            <a className="btn" href={t.pdfHref}>
              {t.pdf}
              <Arrow />
            </a>
            <p className={`small ${styles.also}`}>
              <a href="/resume.json" type="application/json">
                {t.json}
              </a>
            </p>
            <p className="rec">{updated}</p>
          </div>
        </header>

        {/* the record as terraced fields: a role a terrace, rising along the years (a picture of the rows below) */}
        <Terraces />

        <Section id="cv-summary-title" name={t.sections.summary}>
          <p className={`lead ${styles.opening}`}>
            <Inline text={counted(r.basics.summary)} />
          </p>
        </Section>

        <Section id="cv-skills-title" name={t.sections.skills}>
          <dl className={styles.skills}>
            {r.skills.map((s) => (
              <div className={styles.skill} key={s.name}>
                <dt className="rec">{s.name}</dt>
                <dd>{s.keywords.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="cv-exp-title" name={t.sections.experience}>
          {byEmployer(r.work).map((e) => (
            <div className={styles.employer} key={e.name}>
              <p className={styles.lineOf}>
                <span className={styles.employerName}>{e.name}</span>
              </p>
              <ol className={styles.roles} role="list">
                {e.roles.map((w) => (
                  <li className={styles.role} key={`${w.position}-${w.startDate}`}>
                    <div className={styles.lineOf}>
                      <h3 className={styles.position}>{w.position}</h3>
                      <p className={`rec ${styles.right}`}>
                        <Dates start={w.startDate} end={w.endDate} />
                      </p>
                    </div>
                    <ul className={w.highlights.length > 1 ? `${styles.points} ${styles.pointsTwo}` : styles.points}>
                      {w.highlights.map((h) => (
                        <li key={h} className={AWARD.test(h) ? styles.award : undefined}>
                          <Inline text={counted(h)} />
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </Section>

        <Section id="cv-edu-title" name={t.sections.education}>
          {r.education.map((e) => (
            <div className={styles.school} key={e.institution}>
              <p className={styles.lineOf}>
                <span className={styles.employerName}>{e.institution}</span>
              </p>
              <div className={styles.lineOf}>
                <h3 className={styles.position}>{e.degree}</h3>
                <p className={`rec ${styles.right}`}>
                  <span className="nowrap">
                    <time dateTime={year(e.startDate)}>{year(e.startDate)}</time> –{' '}
                    <time dateTime={year(e.endDate)}>{year(e.endDate)}</time>
                  </span>
                </p>
              </div>
              {e.score || e.honors?.length ? (
                <p className={`small ${styles.honours}`}>
                  {[...(e.score ? [t.gpa.replace('{score}', e.score)] : []), ...(e.honors ?? [])].join('; ')}
                </p>
              ) : null}
            </div>
          ))}
        </Section>

        <Section id="cv-certs-title" name={t.sections.certifications}>
          <ul className={styles.certs} role="list">
            {r.certificates.map((c) => (
              <li key={c.name}>{c.name}</li>
            ))}
          </ul>
        </Section>

        {/* paper only: the date, and where the live copy is */}
        <footer className={`rec ${styles.foot}`}>
          <p>
            {updated} · {host}/resume/
          </p>
        </footer>
      </article>
    </PageMain>
  );
}
