import { work } from '@content/pages/work';
import type { DrawingNotes } from '@content/projects/selection';
import { PageMain } from '@/components/page/PageMain';
import { CopyAddress } from '@/components/ui/CopyAddress';
import { Arrow } from '@/components/ui/Arrow';
import { ProjectFigure } from '@/features/projects/ProjectFigure';
import styles from '@/features/projects/projects.module.css';
import { openProjects, type Project, selectionNotes } from '@/features/projects/source';
import { longDate } from '@/lib/dates';
import { collectionLd } from './jsonld';
import { WorkQuestions } from '@/features/ask/WorkQuestions';
import { Essays } from './Essays';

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
      <div className={`folio ${styles.selection}`}>
        <header className={`opening ${styles.opening}`}>
          <h1 id="work-title">{work.title}</h1>
          <p>
            {open.live ? work.open.title : work.intro}
            {!open.live && (
              <a data-js-only className={styles.ask} href="#questions-title" aria-label={work.jump}>
                {work.ask}
                <Arrow className="arrow" />
              </a>
            )}
            <time dateTime={open.read}>{snapshot}</time>
          </p>
        </header>
        <section id="open" aria-label={work.open.title} className={notes && styles.illustrated}>
          {open.projects.map((project, index) => (
            <ProjectRow key={project.repo} project={project} notes={notes?.[index]} />
          ))}
        </section>
        <Essays />
        {!open.live && <WorkQuestions snapshot={snapshot} drawings={drawings} />}
      </div>
    </PageMain>
  );
}

function ProjectRow({ project: p, notes }: { project: Project; notes?: DrawingNotes }) {
  const question = notes && p.line.match(/^[^.!?]+\?(?= )/)?.[0];
  const links = [
    { label: work.open.repo, url: p.url },
    { label: work.open.try, url: p.links.try },
    { label: work.open.about, url: p.links.read },
  ];
  return (
    <article className={styles.row} id={`leaf-${p.repo}`} aria-labelledby={`row-${p.repo}`}>
      <div className={styles.description}>
        <h2 className="section-name" id={`row-${p.repo}`}>
          {p.title}
        </h2>
        <p>
          {question ? (
            <>
              <span className={styles.question}>{question}</span>
              {p.line.slice(question.length)}
            </>
          ) : (
            p.line
          )}
        </p>
        <div className={styles.facts}>
          {[p.language, p.since, p.state ? work.open.states[p.state] : null].filter(Boolean).join(' · ')}
        </div>
        <div className={styles.actions}>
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
      </div>
      {p.figure ? <ProjectFigure figure={p.figure} title={p.title} notes={notes} /> : null}
    </article>
  );
}
