import { hood } from '@content/craft/hood';
import { work } from '@content/pages/work';
import { workCraft } from '@content/pages/work-craft';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { Album, type Leaf } from '@/features/projects/Album';
import styles from '@/features/projects/projects.module.css';
import { openProjects, type Project } from '@/features/projects/source';
import { Inline, InlineLink } from '@/lib/inline';
import type { CaseMeta } from './cases';
import { allCases } from './cases';
import { collectionLd } from './jsonld';

/**
 * Projects (/work/): the river town. What he has built. This page shows the things: what was built, how it works,
 * what it looks like. The Résumé keeps the record (when, where, how much: dates, titles, employers, figures), so none
 * of that stands here, and neither page links to the other.
 *
 * On the paper:
 *   the page's head: the title, and what the page is beside it;
 *   01, In the open: his open projects as an album (features/projects/Album): the repositories pinned on his
 *       GitHub profile, in his order, and no others (his choice of what to show is made there, not here). Each
 *       project tells itself: its words and its picture are its own repository's `.showcase/` folder
 *       (docs/SHOWCASE.md), read on the server (features/projects/source), so a newly pinned project appears without
 *       a change here. The index's last row is the way to the rest: his GitHub, for whoever wants the tour;
 *   02, At scale (`index.section`): the six professional projects as one ruled list on its sheet (a ledger:
 *       styles/leaves.css), newest first, each row its case's link (and its old anchor, /work/#rag-assistant): its
 *       place in the list, its title, what runs live on its page, and what it is (the case's summary). Each case's
 *       own page keeps everything: its figure, years, role, story and evidence;
 * Words: content/pages/work.ts, content/work/*.mdx, and each open project's own showcase.
 */

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-01" → "Dec 1, 2026", or "Dec 1" */
function day(iso: string, year = true): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${SHORT[(m ?? 1) - 1]} ${d}${year ? `, ${y}` : ''}`;
}
const present = (v: string | null): v is string => v !== null && v !== '';

/** What a case has running live on its own page ("Under the hood"), by the case's slug. */
const LIVE = new Map<string, string>(
  (Object.keys(hood) as Array<keyof typeof hood>).map((kind) => [hood[kind].case, workCraft.hood[kind].title]),
);

export async function WorkIndex() {
  const [cases, open] = await Promise.all([allCases(), openProjects()]);
  const { index } = work;
  const words = work.open;

  const leaf = (p: Project): Leaf => ({
    repo: p.repo,
    title: p.title,
    line: p.line,
    state: p.state,
    stateLabel: p.state ? words.states[p.state] : null,
    language: p.language,
    when: day(p.pushed, p.pushed.slice(0, 4) !== open.read.slice(0, 4)),
    kick: [p.state ? words.states[p.state] : null, p.tag, words.since.replace('{year}', String(p.since))].filter(
      present,
    ),
    facts: [p.language, p.licence, words.touched.replace('{date}', day(p.pushed))].filter(present),
    url: p.url,
    links: p.links,
    figure: p.figure,
  });

  return (
    <PageMain page="work" className={styles.root} ld={[collectionLd(cases)]}>
      <Inscription>
        <h1 className="title" id="work-title">
          {work.title}
        </h1>
        <p className="title__under">
          <Inline text={work.intro} />
        </p>
      </Inscription>

      {/* 01: in the open, each project told by its own repository */}
      <section className={`row sec ${styles.first}`} id="open" aria-labelledby="open-title">
        <header className={`sec-head ${styles.headNote}`}>
          <span className="sec-head__n">01</span>
          <h2 className="sec-head__title" id="open-title">
            {words.title}
          </h2>
          <span className={`sec-head__note ${styles.read}`}>
            <i aria-hidden="true" />
            {words.read.replace('{date}', day(open.read))}
          </span>
        </header>
        {open.projects.length ? (
          <Album
            leaves={open.projects.map(leaf)}
            words={{
              heads: words.heads,
              repo: words.repo,
              try: words.try,
              about: words.about,
              control: words.control,
            }}
            foot={words.all}
          />
        ) : null}
      </section>

      {/* 02: at scale, the professional projects. (Each row keeps its case's anchor: /work/#rag-assistant.) */}
      <section className="row sec" aria-labelledby="six-title">
        <header className={`sec-head ${styles.headNote}`}>
          <span className="sec-head__n">02</span>
          <h2 className="sec-head__title" id="six-title">
            {index.section}
          </h2>
          <span className="sec-head__note">{index.title}</span>
        </header>
        <p className={`say ${styles.clientsIntro}`}>
          <Inline text={index.intro} />
        </p>
        <ol className={`ledger ${styles.cases}`} role="list">
          {cases.map((c, i) => (
            <Row c={c} n={i + 1} key={c.slug} />
          ))}
        </ol>
      </section>
    </PageMain>
  );
}

/** One client project: a ruled row, the whole of it its case's link: its place in the list, its title and what
 *  runs live on its page, and what it is (the case's summary). */
function Row({ c, n }: { c: CaseMeta; n: number }) {
  const live = LIVE.get(c.slug);
  return (
    <li className={`ledger__row ${styles.case}`} id={c.slug}>
      <span className={styles.caseN} aria-hidden="true">
        {String(n).padStart(2, '0')}
      </span>
      <div className={styles.caseName}>
        <h3 className={styles.caseHead}>
          <InlineLink href={c.href} className={`ledger__to ${styles.caseTitle}`}>
            <Inline text={c.title} />
          </InlineLink>
        </h3>
        {live ? (
          <p className={styles.hood}>
            <i aria-hidden="true" />
            {workCraft.hood.title}: {live}
          </p>
        ) : null}
      </div>
      <p className={styles.caseLine}>
        <Inline text={c.summary} />
      </p>
      <Arrow className={`arrow ${styles.caseGo}`} />
    </li>
  );
}
