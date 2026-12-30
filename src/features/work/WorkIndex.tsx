import { hood } from '@content/craft/hood';
import { work } from '@content/pages/work';
import { workCraft } from '@content/pages/work-craft';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { buildCraft } from '@/features/craft/build';
import type { PieceKind } from '@/features/craft/client/Piece';
import { Album, type Leaf } from '@/features/projects/Album';
import styles from '@/features/projects/projects.module.css';
import { openProjects, type Project } from '@/features/projects/source';
import { Inline, InlineLink } from '@/lib/inline';
import type { CaseMeta } from './cases';
import { allCases } from './cases';
import { Hoods, type HoodItem } from './Hoods';
import { collectionLd } from './jsonld';

/**
 * Projects (/work/): the river town. What he has built. This page shows the things: what was built, how it works,
 * what it looks like. The Résumé keeps the record (when, where, how much: dates, titles, employers, figures), so none
 * of that stands here, and neither page links to the other.
 *
 * On the paper:
 *   the head   the page's title, and beside it the page's own sentence: what is in the open, and why most of the
 *              work is not;
 *   In the open   his open projects as an album (features/projects/Album), straight under the head: the
 *       repositories pinned on his GitHub profile, in his order, and no others (his choice of what to show is made
 *       there, not here). Each project tells itself: its words and its picture are its own repository's
 *       `.showcase/` folder (docs/SHOWCASE.md), read on the server (features/projects/source), so a newly pinned
 *       project appears without a change here. The index's last row is the way to the rest: his GitHub, for whoever
 *       wants the tour;
 *   At scale (`index.section`)   the six professional projects as one ruled list on a sheet (a ledger:
 *       styles/leaves.css), newest first, each row its case's link (and its old anchor, /work/#rag-assistant): its
 *       title, what it is (the case's summary), and what runs live on its page, which is the way down to that
 *       piece. Each case's own page keeps everything: its figure, years, role, story and evidence;
 *   Under the hood (`hood`)   the three live pieces of those projects, on one sheet, one open at a time (./Hoods):
 *       a grammar holding a model's output, the site search grading itself, and the record of where the site's
 *       words came from. Each runs in the reader's browser, and is asked for only when the reader reaches it.
 * Words: content/pages/work.ts, content/work/*.mdx, and each open project's own showcase.
 */

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-01" → "Dec 1, 2026", or "Dec 1" */
function day(iso: string, year = true): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${SHORT[(m ?? 1) - 1]} ${d}${year ? `, ${y}` : ''}`;
}
const present = (v: string | null): v is string => v !== null && v !== '';

/** The live pieces ("Under the hood"), in the order they are shown. */
const KINDS: PieceKind[] = ['mask', 'eval', 'lineage'];
/** What a case has running live on its own page, by the case's slug. */
const LIVE = new Map<string, PieceKind>(KINDS.map((kind) => [hood[kind].case, kind]));

export async function WorkIndex() {
  const [cases, open] = await Promise.all([allCases(), openProjects()]);
  const { index } = work;
  const words = work.open;
  const craft = buildCraft();
  const pieces: HoodItem[] = KINDS.filter((kind) => kind !== 'mask' || craft.mask).map((kind) => ({
    kind,
    title: workCraft.hood[kind].title,
    tie: <Inline text={hood[kind].tie} />,
    from: <Inline text={cases.find((c) => c.slug === hood[kind].case)?.title ?? ''} />,
    size: craft.sizes[kind],
  }));
  /** the pieces this build shows: a row leads down only to a piece that is there */
  const shown = new Set(pieces.map((p) => p.kind));

  const leaf = (p: Project): Leaf => ({
    repo: p.repo,
    title: p.title,
    line: p.line,
    stateLabel: p.state ? words.states[p.state] : null,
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
    <PageMain page="work" ld={[collectionLd(cases)]}>
      <Inscription>
        <h1 className="title" id="work-title">
          {work.title}
        </h1>
        <p className="deck">
          <Inline text={work.intro} />
        </p>
      </Inscription>

      {/* in the open, each project told by its own repository */}
      {open.projects.length ? (
        <section className="row sec" id="open" aria-labelledby="open-title">
          <Album
            leaves={open.projects.map(leaf)}
            words={{ repo: words.repo, try: words.try, about: words.about, control: words.control }}
            head={{ id: 'open-title', title: words.title, note: words.read.replace('{date}', day(open.read)) }}
            foot={words.all}
          />
        </section>
      ) : null}

      {/* at scale, the professional projects. (Each row keeps its case's anchor: /work/#rag-assistant.) */}
      <section className="row sec" aria-labelledby="six-title">
        <header className="sec-head">
          <h2 className="sec-head__title" id="six-title">
            {index.section}
          </h2>
          <p className="sec-head__deck">
            <Inline text={index.intro} />
          </p>
          <span className="sec-head__note">{index.title}</span>
        </header>
        <div className={`sheet ledger ledger--sheet ${styles.cases}`}>
          <p className={`ledger__head ${styles.casesHead}`} aria-hidden="true">
            <span>{index.heads.project}</span>
            <span>{index.heads.what}</span>
            <span data-js-only="">{index.heads.live}</span>
          </p>
          <ol role="list">
            {cases.map((c) => {
              const live = LIVE.get(c.slug);
              return <Row c={c} live={live && shown.has(live) ? live : undefined} key={c.slug} />;
            })}
          </ol>
        </div>
      </section>

      {/* under the hood: the three live pieces of those projects, one open at a time. (Without the page's script no
          piece can run: the part, and the rows' ways down to it, are not offered: data-js-only, styles/base.css.) */}
      {pieces.length ? (
        <section className="row sec" id="hood" aria-labelledby="hood-title" data-js-only="">
          <header className="sec-head">
            <h2 className="sec-head__title" id="hood-title">
              {workCraft.hood.title}
            </h2>
            <p className="sec-head__deck">
              <Inline text={work.hood.intro} />
            </p>
            <span className="sec-head__note">{work.hood.note}</span>
          </header>
          <Hoods items={pieces} words={{ index: work.hood.index, from: work.hood.from }} />
        </section>
      ) : null}
    </PageMain>
  );
}

/** One project at scale: a ruled row, the whole of it its case's link: its title, what it is (the case's summary),
 *  what runs live on its page (the way down to that piece, on this page), and the mark of a way on. */
function Row({ c, live }: { c: CaseMeta; live: PieceKind | undefined }) {
  return (
    <li className={`ledger__row ${styles.case}`} id={c.slug}>
      <h3 className={styles.caseHead}>
        <InlineLink href={c.href} className={`ledger__to ${styles.caseTitle}`}>
          <Inline text={c.title} />
        </InlineLink>
      </h3>
      <p className={styles.caseLine}>
        <Inline text={c.summary} />
      </p>
      <p className={styles.caseLive} data-js-only="">
        {live ? (
          <a className={styles.caseHood} href={`#hood-${live}`}>
            {workCraft.hood[live].title}
          </a>
        ) : null}
      </p>
      <Arrow className={`arrow ${styles.caseGo}`} />
    </li>
  );
}
