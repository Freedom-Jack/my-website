import type { ReactNode } from 'react';
import { site } from '@content/site';
import { writing } from '@content/pages/writing';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { repoUrl } from '@/features/github/rules';
import { longDate } from '@/lib/dates';
import { breadcrumbLd } from '@/lib/jsonld';
import { CopyAddress } from '@/components/ui/CopyAddress';
import { blogPostingLd } from './jsonld';
import { componentsFor } from './mdx';
import type { Note } from './notes';
import { NoteFigure, NoteSign, minutes } from './parts';
import styles from './article.module.css';

/**
 * One post (/writing/<slug>/), inside the lake: every post in the one form, short or long, made to be read. After
 * Anthropic's and OpenAI's article pages (Jack, 2026-12-02: "what about openai anthropic design?").
 *
 * Its head: its type and topic, and its title alone (Jack, 2026-12-02: no line under it), centred under the
 * painting. Then its words in one centred column, on a clearing in the painting: a mist of the paper lies behind
 * them, so they read on clean paper while the painting stays at the window's edges. Over the words a ruled bar, as
 * OpenAI's: his name, its date and its reading time, and a way to share it (copy its address; where it is discussed
 * on LinkedIn). Everything in the column (a picture, a table, the tally) kept to it; at its end his signature and
 * its seals. Wide, a rail on each side that stays in view, its top level with the bar, as Anthropic's: at the left
 * its sections ("On this page", for a post with two or more), at the right its facts ("About this post":
 * published, updated, type, topic, length, project, its commits and what they changed, where it is discussed; each
 * only where the post has it). Narrow, the bar first, then the sections, the words and the facts. A thin line under
 * the header shows how far it has been read.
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
      ld={
        meta.draft
          ? []
          : [
              blogPostingLd(meta),
              breadcrumbLd([
                { name: 'Work', path: '/work/' },
                { name: meta.title, path: meta.href },
              ]),
            ]
      }
    >
      <div className={styles.progress} aria-hidden="true" />
      <article aria-labelledby="note-title">
        <header className={`row page-head ${styles.head}`}>
          {meta.kind || meta.topic || meta.draft ? (
            <p className={styles.kicker}>
              {meta.draft && <span>{writing.draft}</span>}
              {meta.kind ? <span>{writing.kinds[meta.kind]}</span> : null}
              {meta.topic ? <span>{writing.topics[meta.topic]}</span> : null}
            </p>
          ) : null}
          <h1 className={`title title--long ${styles.title}`} id="note-title">
            {meta.title}
          </h1>
        </header>

        <div className={`row ${styles.body}`}>
          <div className={styles.bar}>
            <p className={styles.by}>
              <span className={styles.author}>{site.name}</span>
              <time dateTime={meta.published}>{longDate(meta.published)}</time>
              <span>{minutes(meta)}</span>
            </p>
            {!meta.draft && (
              <div className={styles.share}>
                <CopyAddress
                  value={`${site.url}${meta.href}`}
                  label={writing.share.copy}
                  copiedLabel={writing.share.copied}
                />
                {meta.linkedin ? (
                  <a href={meta.linkedin} rel="noopener" className={styles.shareButton}>
                    {writing.share.linkedin} <Arrow className="arrow arrow--out" />
                  </a>
                ) : null}
              </div>
            )}
          </div>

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
              <Fact name={meta.draft ? f.draftDate : f.published}>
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
                    {f.linkedin} <Arrow className="arrow arrow--out" />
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
