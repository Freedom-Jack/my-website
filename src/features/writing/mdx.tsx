import type { ReactNode } from 'react';
import { InlineLink } from '@/lib/inline';
import type { NoteMeta } from './notes';
import { TallyFigure } from './parts';
import styles from './article.module.css';

/** How a note's Markdown is set on its page: every note in the one form (article.module.css). */

type Kids = { children?: ReactNode };

/**
 * A quotation with its source (in MDX: <Quote cite="https://…">, its paragraphs, </Quote>): the text's voice, set
 * off by a rule at its left; its source, named by its address and linked, under it in the record's voice.
 */
export function Quote({ cite, children }: Kids & { cite?: string }) {
  const host = cite ? new URL(cite).host.replace(/^www\./, '') : '';
  return (
    <figure className={styles.quote}>
      <blockquote cite={cite}>{children}</blockquote>
      {cite ? (
        <figcaption className="rec">
          <InlineLink href={cite}>{host}</InlineLink>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** The components a note's body is rendered with: <Tally /> is the note's own tally (its front matter's), where
 *  the body places it. */
export const componentsFor = (note: NoteMeta) => ({
  Quote,
  Tally: () => (note.tally ? <TallyFigure tally={note.tally} className={styles.tally} /> : null),
});
