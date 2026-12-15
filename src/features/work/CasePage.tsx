import { Children, type ComponentProps, isValidElement, type ReactNode } from 'react';
import { hood } from '@content/craft/hood';
import { reviewing } from '@content/personal';
import { casePage } from '@content/pages/case';
import { work } from '@content/pages/work';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Diagram } from '@/components/ui/Diagram';
import { MarginNote } from '@/components/ui/MarginNote';
import { buildCraft } from '@/features/craft/build';
import type { PieceKind } from '@/features/craft/client/Piece';
import { Hood } from '@/features/craft/Hood';
import { splitFigure } from '@/lib/figure';
import { Inline } from '@/lib/inline';
import type { Case } from './cases';
import styles from './work.module.css';

/** The live piece of "Under the hood" each case is tied to (content/craft/hood.ts `case`). */
const LIVE: Record<string, PieceKind> = {
  [hood.mask.case]: 'mask',
  [hood.eval.case]: 'eval',
  [hood.lineage.case]: 'lineage',
};
/** The part of a case's body its drawing follows. */
const DRAWN_AFTER = 'my-part';

/** Keep old bookmarks readable without sending an unverified account in HTML or page data. */
export function CasePage({ c }: { c: Case }) {
  const { meta } = c;
  return (
    <PageMain page="case">
      <Inscription>
        <h1 className="title title--long" id="case-title">
          <Inline text={meta.title} />
        </h1>
        <p className="title__under">
          <strong>{work.archive.label}</strong> · {work.archive.note}
        </p>
      </Inscription>
      {reviewing && <ArchivedDraft c={c} />}
    </PageMain>
  );
}

function ArchivedDraft({ c }: { c: Case }) {
  const { meta, Body } = c;
  const fig = splitFigure(meta.figure);
  const projected = meta.figure.basis === 'projected';
  const live = LIVE[meta.slug];
  // (the piece's size, said before it is reached, and whether the build could make it: computed from content/)
  const craft = live ? buildCraft() : null;

  const drawing = meta.diagram ? (
    <Diagram
      name={meta.diagram.name}
      caption={meta.diagram.caption}
      steps={meta.diagram.steps}
      className={styles.drawing}
    />
  ) : null;

  /** A part of the body (section.case__part, made by the MDX transform: its h2, then its content): the name in the
   *  rail, the words beside it; the drawing follows "My part". */
  function Part({ children }: ComponentProps<'section'>) {
    const [head, ...rest] = Children.toArray(children);
    const id = isValidElement<{ id?: string }>(head) ? head.props.id : undefined;
    return (
      <>
        <section className={styles.part} data-part={id}>
          <div className={styles.partRail}>{head}</div>
          <div className={styles.partBody}>{rest}</div>
        </section>
        {id === DRAWN_AFTER ? drawing : null}
      </>
    );
  }
  const Label = ({ children, id }: ComponentProps<'h2'>): ReactNode => (
    <h2 className="label" id={id}>
      {children}
    </h2>
  );

  return (
    <details id="archive-draft" className={styles.archive}>
      <summary>{work.archive.show}</summary>
      <p className={styles.by}>
        {meta.org} · {meta.years} · {meta.role}
      </p>

      {/* the figure, large, and the summary beside it */}
      <section className={`row sec sec--first ${styles.lede}`} aria-labelledby="case-title">
        <div className={styles.fig}>
          <p className={projected ? `num num--projected ${styles.figNum}` : `num ${styles.figNum}`}>
            <span className={meta.figure.lead ? `num__lead ${styles.notation}` : 'num__lead'}>
              {fig.lead || '\u00a0'}
            </span>
            {fig.value}
          </p>
          <p className={`soft ${styles.measure}`}>
            <Inline text={meta.figure.note} />
          </p>
          {meta.figure.basis === 'internal' ? <p className="rec">{casePage.basis.internal}</p> : null}
        </div>
        <p className={`lead ${styles.summary}`}>
          <Inline text={meta.summary} />
        </p>
      </section>

      <article className={`row ${styles.body}`} aria-labelledby="case-title">
        <Body components={{ Note: MarginNote, section: Part, h2: Label }} />
      </article>

      {live && craft && (live !== 'mask' || craft.mask) ? <Hood kind={live} size={craft.sizes[live]} /> : null}

      {meta.evidence.length ? null : (
        <footer className={`row sec ${styles.end}`}>
          <p className={`rec ${styles.nda}`}>{casePage.nda}</p>
        </footer>
      )}
    </details>
  );
}
