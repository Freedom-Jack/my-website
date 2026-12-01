import { writing } from '@content/pages/writing';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { longDate } from '@/lib/dates';
import { Inline, InlineLink } from '@/lib/inline';
import { NoteFilter, type Facet, type Row } from './NoteFilter';
import { allNotes, featuredNote, type NoteMeta } from './notes';
import { NotePlate, minutes } from './parts';
import styles from './writing.module.css';

/** "Nov 26, 2026": the list's dates, short. */
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${SHORT[m! - 1]} ${d}, ${y}`;
};
const min = (n: NoteMeta) => writing.min.replace('{n}', String(n.minutes));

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

/** What the filter chooses by, each choice with the notes that have it (only what some note has is offered). A topic,
 *  a type and a project are ordered by how many notes have them (the most used first, so a long group's first few,
 *  which it shows before "Show all", are the ones that matter); the years newest first; what a note includes and its
 *  reading time in their own order. */
function facets(notes: NoteMeta[]): Facet[] {
  const tally = (pick: (n: NoteMeta) => string[]) => {
    const m = new Map<string, number>();
    for (const n of notes) for (const v of pick(n)) m.set(v, (m.get(v) ?? 0) + 1);
    return m;
  };
  const byUse = (m: Map<string, number>, label: (id: string) => string) =>
    [...m.keys()]
      .map((id) => ({ id, label: label(id) }))
      .sort((a, b) => m.get(b.id)! - m.get(a.id)! || a.label.localeCompare(b.label));
  const inOrder = (ids: string[], m: Map<string, number>, label: (id: string) => string) =>
    ids.filter((id) => m.has(id)).map((id) => ({ id, label: label(id) }));
  const includes = tally((n) => n.includes);
  const lengths = tally((n) => [n.length]);
  const years = tally((n) => [n.year]);
  return [
    {
      id: 'topic',
      label: writing.filter.by.topic,
      options: byUse(
        tally((n) => (n.topic ? [n.topic] : [])),
        (id) => writing.topics[id]!,
      ),
    },
    {
      id: 'kind',
      label: writing.filter.by.kind,
      options: byUse(
        tally((n) => (n.kind ? [n.kind] : [])),
        (id) => writing.kinds[id]!,
      ),
    },
    {
      id: 'project',
      label: writing.filter.by.project,
      options: byUse(
        tally((n) => (n.from ? [n.from.repo] : [])),
        (id) => id,
      ),
    },
    {
      id: 'includes',
      label: writing.filter.by.includes,
      options: inOrder(Object.keys(writing.includes), includes, (id) => writing.includes[id]!),
    },
    {
      id: 'length',
      label: writing.filter.by.length,
      options: inOrder(
        writing.lengths.map((l) => l.id),
        lengths,
        (id) => writing.lengths.find((l) => l.id === id)!.label,
      ),
    },
    {
      id: 'year',
      label: writing.filter.by.year,
      options: [...years.keys()]
        .sort()
        .reverse()
        .map((id) => ({ id, label: id })),
    },
  ].filter((f) => f.options.length > 0);
}

/** A note's properties, as the filter reads them. */
const row = (n: NoteMeta): Row => ({
  key: n.slug,
  date: n.published,
  minutes: n.minutes,
  order: n.number,
  values: {
    topic: n.topic ? [n.topic] : [],
    kind: n.kind ? [n.kind] : [],
    project: n.from ? [n.from.repo] : [],
    includes: n.includes,
    length: [n.length],
    year: [n.year],
  },
  search: [
    n.title,
    n.description,
    n.topic ? writing.topics[n.topic] : '',
    n.kind ? writing.kinds[n.kind] : '',
    n.from?.repo ?? '',
    ...n.includes.map((k) => writing.includes[k]),
  ]
    .join(' ')
    .toLowerCase(),
});

/**
 * Writing (/writing/): the lake pavilion, where he writes.
 *
 * Its head, then one note featured (the newest marked `featured`, else the newest): its plate beside its title, its
 * line, its date and the way to it. Then every note as one compact ruled list, newest first: its title and line,
 * then its properties (its type, its topic, the project it came from, its reading time, its date). Beside the list,
 * the filter (./NoteFilter, the page's only script): a search, and every property to choose by, each choice with
 * how many notes it would show; the list's order. Without a script the list is whole and nothing is chosen. A note
 * opens on its own page, all in one form (NotePage). Then the feed. Words: content/pages/writing.ts and
 * content/writing/*.mdx.
 */
export async function WritingIndex() {
  const notes = await allNotes();
  const featured = featuredNote(notes);
  const c = writing.list.columns;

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
          <sup>{notes.length}</sup>
        </h2>
        <NoteFilter facets={facets(notes)} rows={notes.map(row)} />
        <div className={styles.list}>
          <div className={styles.head} aria-hidden="true">
            <span>{c.title}</span>
            <span>{c.kind}</span>
            <span>{c.topic}</span>
            <span>{c.project}</span>
            <span>{c.read}</span>
            <span>{c.date}</span>
          </div>
          <ol className={styles.notes} role="list" data-notes="">
            {notes.map((n) => (
              <li key={n.slug} className={styles.note} data-note={n.slug} data-topic={n.topic} data-kind={n.kind}>
                <span className={styles.noteText}>
                  <InlineLink href={n.href} className={styles.noteTitle}>
                    {n.title}
                  </InlineLink>
                  <span className={styles.noteLine}>{n.description}</span>
                </span>
                <span className={styles.props}>
                  <span className={styles.prop}>{n.kind ? writing.kinds[n.kind] : null}</span>
                  <span className={styles.prop}>{n.topic ? writing.topics[n.topic] : null}</span>
                  <span className={`${styles.prop} ${styles.project}`}>{n.from?.repo ?? null}</span>
                  <span className={`${styles.prop} ${styles.read}`}>{min(n)}</span>
                  <time className={`${styles.prop} ${styles.date}`} dateTime={n.published}>
                    {shortDate(n.published)}
                  </time>
                </span>
              </li>
            ))}
          </ol>
          <p className={styles.none} data-none="" hidden>
            {writing.list.none}
          </p>
          <p className={styles.feed}>
            <InlineLink href="/writing/feed.xml" className="rec">
              {writing.feed.link}
            </InlineLink>
          </p>
        </div>
      </section>
    </PageMain>
  );
}
