import type { CSSProperties } from 'react';
import { work } from '@content/pages/work';
import type { DrawingNotes } from '@content/projects/selection';
import { Opening } from '@/components/page/Opening';
import { PageMain } from '@/components/page/PageMain';
import { CopyAddress } from '@/components/ui/CopyAddress';
import { Arrow } from '@/components/ui/Arrow';
import { Moorings } from '@/features/projects/Moorings';
import moor from '@/features/projects/moorings.module.css';
import { ProjectFigure } from '@/features/projects/ProjectFigure';
import styles from '@/features/projects/projects.module.css';
import { openProjects, type Project, selectionNotes } from '@/features/projects/source';
import { longDate } from '@/lib/dates';
import { collectionLd } from './jsonld';
import { WorkQuestions } from '@/features/ask/WorkQuestions';
import { Essays } from './Essays';

const state = (p: Project) => (p.state ? work.open.states[p.state] : null);

export async function WorkIndex() {
  const open = await openProjects();
  const notes = selectionNotes(open);
  const snapshot = work.asOf.replace('{date}', longDate(open.read));
  // Only this edition has a verified key for every mark on the drawing.
  // Share the same figure and notes with the matching answer on this page.
  const drawings = notes?.flatMap((pointers, i) => {
    const { repo, title, figure } = open.projects[i]!;
    if (!figure?.caption) return [];
    return [
      {
        href: `/work/#row-${repo}`,
        caption: figure.caption,
        view: <ProjectFigure key={repo} figure={figure} title={title} notes={pointers} besideAnswer />,
      },
    ];
  });
  return (
    <PageMain page="work" ld={[collectionLd(open.projects)]}>
      <div className="folio">
        <Opening
          id="work-title"
          name={work.title}
          ways={
            !open.live && (
              <a data-js-only className={styles.ask} href="#questions-title" aria-label={work.jump}>
                {work.ask}
                <Arrow className="arrow" />
              </a>
            )
          }
        />
        {/* The projects as one object: every project by name under the page's name, and the one the stroke lies at
            open beside them, on the name's line.
            The river they are moored on is the painting's own, which rides along the town as the stroke goes
            (features/projects/Moorings). */}
        <div className={moor.moor}>
          <Moorings
            label={work.intro}
            heading={work.open.title}
            className={notes ? `open-rise ${styles.illustrated}` : 'open-rise'}
            items={open.projects.map((p) => ({
              repo: p.repo,
              title: p.title,
              facts: [p.since, state(p)].filter(Boolean).join(' · '),
            }))}
            leaves={open.projects.map((project, index) => (
              <ProjectLeaf key={project.repo} project={project} notes={notes?.[index]} />
            ))}
          />
          {/* when the projects were read: the object's own date, at its foot */}
          <p className={moor.read}>
            <time dateTime={open.read}>{snapshot}</time>
          </p>
        </div>
        <Essays />
        {!open.live && <WorkQuestions snapshot={snapshot} drawings={drawings} />}
      </div>
    </PageMain>
  );
}

/** One project's leaf: its name, its question and its line, where it stands, the ways out, and its drawing. */
function ProjectLeaf({ project: p, notes }: { project: Project; notes?: DrawingNotes }) {
  const question = notes && p.line.match(/^[^.!?]+\?(?= )/)?.[0];
  const links = [
    { label: work.open.repo, url: p.url },
    { label: work.open.try, url: p.links.try },
    { label: work.open.about, url: p.links.read },
  ];
  return (
    <>
      <h2 className="section-name" id={`row-${p.repo}`}>
        {p.title}
      </h2>
      <p className={moor.words}>
        {question ? (
          <>
            <span className={styles.question}>{question}</span>
            {p.line.slice(question.length)}
          </>
        ) : (
          p.line
        )}
      </p>
      <div className={`${styles.facts} ${moor.where}`}>
        {[p.language, p.since, state(p)].filter(Boolean).join(' · ')}
      </div>
      <div className={`handles ${styles.actions} ${moor.ways}`}>
        {links.map(
          ({ label, url }) =>
            url && (
              <a
                href={url}
                key={label}
                aria-label={work.forProject.replace('{action}', label).replace('{name}', p.title)}
                rel="noopener"
              >
                {label}
                <Arrow className="arrow arrow--out" />
              </a>
            ),
        )}
        <CopyAddress label={work.copyRepo} value={p.url} subject={p.title} />
      </div>
      {p.figure ? (
        <div className={moor.plate} style={{ '--shape': p.figure.width / p.figure.height } as CSSProperties}>
          <ProjectFigure figure={p.figure} title={p.title} notes={notes} />
        </div>
      ) : null}
    </>
  );
}
