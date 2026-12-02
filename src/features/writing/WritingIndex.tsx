import { writing } from '@content/pages/writing';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { longDate } from '@/lib/dates';
import { Inline, InlineLink } from '@/lib/inline';
import { NoteList } from './NoteList';
import { allNotes, featuredNote, noteIndex, type NoteMeta } from './notes';
import { ASKS, PAGE_SIZE, facetsOf } from './properties';
import { NotePlate, minutes } from './parts';
import styles from './writing.module.css';

/** A note's kind and topic, as words ("Experiment · Evaluation"). */
function Kicker({ note, className }: { note: NoteMeta; className?: string }) {
  const parts = [note.kind ? writing.kinds[note.kind] : '', note.topic ? writing.topics[note.topic] : ''];
  return (
    <p className={className}>
      {parts.filter(Boolean).map((p) => (
        <span key={p}>{p}</span>
      ))}
    </p>
  );
}

/** The featured note: its plate (its picture of the work, or its closing line, signed and sealed) beside its title,
 *  its line and the way to it. */
function Featured({ note }: { note: NoteMeta }) {
  return (
    <section className={`row ${styles.featured}`} aria-labelledby="featured-title">
      <p className={styles.featuredLabel}>{writing.featured}</p>
      <NotePlate note={note} className={styles.featuredPlate} />
      <div className={styles.featuredText}>
        <Kicker note={note} className={styles.kicker} />
        <h2 className={styles.featuredTitle} id="featured-title">
          <InlineLink href={note.href} className={styles.titleLink}>
            {note.title}
          </InlineLink>
        </h2>
        <p className={styles.featuredLine}>
          <Inline text={note.description} />
        </p>
        <p className={styles.meta}>
          <time dateTime={note.published}>{longDate(note.published)}</time>
          <span>{minutes(note)}</span>
        </p>
        <p>
          <InlineLink href={note.href} className={`go ${styles.go}`}>
            {writing.read}
            <Arrow />
          </InlineLink>
        </p>
      </div>
    </section>
  );
}

/**
 * Writing (/writing/, and its numbered pages /writing/page/<n>/ for a reader without a script): the lake pavilion,
 * where he writes.
 *
 * Its head, then one note featured (the newest marked `featured`, else the newest): its plate beside its title, its
 * line, its date and the way to it. Then the list, newest first, a row a note: its title and line, then its type,
 * topic, project, reading time and date; beside it the filter (./NoteList, the page's only script). The page draws one
 * page of the list (PAGE_SIZE notes), so it weighs the same however many notes there are; every note is in the
 * build's index (/writing/notes.json), which the list asks for only when the reader turns to it. Without a script
 * the numbered pages lead on. Then the feed. Words: content/pages/writing.ts and content/writing/*.mdx.
 */
/** Before the first paint: an address that asks for a choice or an order hides the list until the list has made
 *  it (NoteList), so a shared address never shows the wrong notes first; and shows it anyway after four seconds, should
 *  the script never come. */
const BEFORE_PAINT = `(function(){if(new RegExp(${JSON.stringify(ASKS.source)}).test(location.search)){var h=document.documentElement;h.classList.add('notes-pending');setTimeout(function(){h.classList.remove('notes-pending')},4000)}})()`;

/** A numbered page's address: the first is Writing itself. */
const pageHref = (n: number) => (n <= 1 ? '/writing/' : `/writing/page/${n}/`);

export async function WritingIndex({ page = 1 }: { page?: number } = {}) {
  const notes = await allNotes();
  const featured = featuredNote(notes);
  const { notes: entries, tag } = await noteIndex();
  const pages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const offset = (page - 1) * PAGE_SIZE;

  return (
    <PageMain page="writing" className={styles.page}>
      <Inscription>
        <h1 className="title" id="writing-title">
          {writing.title}
        </h1>
        <p className={`title__under ${styles.intro}`}>
          <Inline text={writing.intro} />
        </p>
      </Inscription>

      {featured ? <Featured note={featured} /> : null}

      <section className={`row ${styles.all}`} aria-labelledby="all-title">
        <h2 className={styles.allTitle} id="all-title">
          {writing.list.title}
          <sup>{entries.length}</sup>
        </h2>
        <script dangerouslySetInnerHTML={{ __html: BEFORE_PAINT }} />
        <NoteList
          first={entries.slice(offset, offset + PAGE_SIZE)}
          offset={offset}
          total={entries.length}
          facets={facetsOf(entries)}
          index={`/writing/notes.json?v=${tag}`}
        >
          {pages > 1 ? (
            <nav className={styles.pages} aria-label={writing.list.pages}>
              {page > 1 ? <a href={pageHref(page - 1)}>{writing.list.newer}</a> : null}
              {page < pages ? <a href={pageHref(page + 1)}>{writing.list.older}</a> : null}
            </nav>
          ) : null}
          <p className={styles.feed}>
            <InlineLink href="/writing/feed.xml" className="rec">
              {writing.feed.link}
            </InlineLink>
          </p>
        </NoteList>
      </section>
    </PageMain>
  );
}
