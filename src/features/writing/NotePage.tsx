import type { ReactNode } from 'react';
import { site } from '@content/site';
import { writing } from '@content/pages/writing';
import { PageMain } from '@/components/page/PageMain';
import { repoUrl } from '@/features/github/rules';
import { longDate } from '@/lib/dates';
import { breadcrumbLd } from '@/lib/jsonld';
import { blogPostingLd } from './jsonld';
import { componentsFor } from './mdx';
import type { Note } from './notes';
import { NoteFigure, NoteSign, minutes } from './parts';
import styles from './article.module.css';

/**
 * One note (/writing/<slug>/), inside the lake: every note in the one form, short or long, made to be read.
 *
 * Its head, centred: its type and topic, its title, its line, and the byline (his name, its date, its reading time).
 * Then its words in one centred column (about 66 characters to a line), everything in it (a picture, a table, the
 * tally) kept to that column; at its end his signature and its seals. Wide, a rail on
 * each side that stays in view: at the left its sections ("On this page", for a note with two or more), at the right
 * its facts ("About this note": published, updated, type, topic, length, project, its commits and what they changed,
 * where it is discussed; each only where the note has it). Narrow, the sections over the words and the facts after
 * them. A thin line under the header shows how far it has been read.
 * Words: content/writing/<slug>.mdx and content/pages/writing.ts.
 */
const count = (n: number) => n.toLocaleString('en-US');

/** One line of the note's facts: its name, what it is. */
const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
);

export function NotePage({ note }: { note: Note }) {
  const { meta, Body } = note;
  const updated = meta.modified && meta.modifiedNote ? meta.modified : null;
  const contents = meta.sections.length >= 2 ? meta.sections : [];
  const commits = [...(meta.from?.commits ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  const repo = meta.from ? repoUrl(meta.from.repo) : null;
  const f = writing.facts;
  const sum = (k: 'files' | 'added' | 'removed') => commits.reduce((n, c) => n + c[k], 0);
  const [files, added, removed] = [sum('files'), sum('added'), sum('removed')];
  return (
    <PageMain
      page="article"
      className={styles.page}
      ld={[
        blogPostingLd(meta),
        breadcrumbLd([
          { name: writing.title, path: '/writing/' },
          { name: meta.title, path: meta.href },
        ]),
      ]}
    >
      <div className={styles.progress} aria-hidden="true" />
      <article aria-labelledby="note-title">
        <header className={`row page-head ${styles.head}`}>
          {meta.kind || meta.topic ? (
            <p className={styles.kicker}>
              {meta.kind ? <span>{writing.kinds[meta.kind]}</span> : null}
              {meta.topic ? <span>{writing.topics[meta.topic]}</span> : null}
            </p>
          ) : null}
          <h1 className={`title title--long ${styles.title}`} id="note-title">
            {meta.title}
          </h1>
          <p className={styles.dek}>{meta.description}</p>
          <p className={styles.byline}>
            <span className={styles.author}>{site.name}</span>
            <time dateTime={meta.published}>{longDate(meta.published)}</time>
            <span>{minutes(meta)}</span>
          </p>
        </header>

        <div className={`row ${styles.body}`}>
          {contents.length ? (
            <nav className={styles.contents} aria-labelledby="contents-title">
              <p id="contents-title" className={styles.railTitle}>
                {writing.contents}
              </p>
              <ol role="list">
                {contents.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>
                      <span className={styles.step} aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {s.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}

          <div className={styles.prose} data-prose="">
            <NoteFigure note={meta} className={styles.figure} eager />
            <Body components={componentsFor(meta)} />
            <NoteSign note={meta} where="p" className={styles.sign} />
          </div>

          <aside className={styles.facts} aria-labelledby="facts-title">
            <p id="facts-title" className={styles.railTitle}>
              {f.label}
            </p>
            <dl>
              <Fact name={f.published}>
                <time dateTime={meta.published}>{longDate(meta.published)}</time>
              </Fact>
              {updated ? (
                <Fact name={meta.modifiedNote!}>
                  <time dateTime={updated}>{longDate(updated)}</time>
                </Fact>
              ) : null}
              {meta.kind ? <Fact name={f.kind}>{writing.kinds[meta.kind]}</Fact> : null}
              {meta.topic ? <Fact name={f.topic}>{writing.topics[meta.topic]}</Fact> : null}
              <Fact name={f.length}>
                {f.words.replace('{n}', count(meta.words))} · {writing.min.replace('{n}', String(meta.minutes))}
              </Fact>
              {meta.from ? (
                <Fact name={f.from}>{repo ? <a href={repo}>{meta.from.repo}</a> : meta.from.repo}</Fact>
              ) : null}
              {commits.length ? (
                <Fact name={f.commits}>
                  <ol role="list" className={styles.commits}>
                    {commits.map((c) => (
                      <li key={c.sha}>
                        {repo ? (
                          <a href={`${repo}/commit/${c.sha}`} className={styles.hash}>
                            {c.sha.slice(0, 7)}
                          </a>
                        ) : (
                          <span className={styles.hash}>{c.sha.slice(0, 7)}</span>
                        )}
                        <span className={styles.subject}>{c.subject}</span>
                      </li>
                    ))}
                  </ol>
                </Fact>
              ) : null}
              {commits.length ? (
                <Fact name={f.changes}>
                  {count(files)} {files === 1 ? writing.commit.file : writing.commit.files} · +{count(added)} −
                  {count(removed)}
                </Fact>
              ) : null}
              {meta.linkedin ? (
                <Fact name={f.discussed}>
                  <a href={meta.linkedin} rel="noopener">
                    {f.linkedin}
                    <span aria-hidden="true"> ↗</span>
                  </a>
                </Fact>
              ) : null}
            </dl>
          </aside>
        </div>
      </article>
    </PageMain>
  );
}
