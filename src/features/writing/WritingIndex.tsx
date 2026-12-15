import { journal } from '@content/journal';
import { writing } from '@content/pages/writing';
import { reviewing } from '@content/personal';
import { PageMain } from '@/components/page/PageMain';
import { monthYear, shortMonthYear, longDate } from '@/lib/dates';
import { byMonth, continuesDay, entries } from './journal';
import { PictureView } from './PictureView';
import styles from './writing.module.css';

export function WritingIndex() {
  const posts = entries(journal, reviewing);
  const samples = posts.length > 0 && posts.every((entry) => entry.draft);
  const months = byMonth(posts);
  return (
    <PageMain page="writing">
      <div className="folio">
        <header className={styles.title}>
          <h1 className="display-title">{writing.title}</h1>
          {samples && <small>{writing.samples}</small>}
        </header>
        {months.length === 0 && (
          <div className={styles.blank}>
            {/* eslint-disable-next-line @next/next/no-img-element -- original vector drawing */}
            <img src="/images/desk/blank.svg" alt="" width="484" height="208" />
            <p>{writing.empty}</p>
          </div>
        )}
        {months.map(([month, posts]) => (
          <section className={styles.month} key={month} aria-labelledby={`month-${month}`}>
            <h2 id={`month-${month}`}>
              <time dateTime={month}>
                <i>{monthYear(month).split(' ')[0]}</i> <span>{month.slice(0, 4)}</span>
              </time>
            </h2>
            <div>
              {posts.map(({ id, date, paragraphs, picture, draft }, i) => (
                <article
                  key={id}
                  id={`entry-${id}`}
                  data-illustrated={picture ? true : undefined}
                  data-same-day={continuesDay(posts[i - 1], { date, draft }) || undefined}
                >
                  <div className={styles.date} data-draft={draft ? (samples ? 'target' : 'always') : undefined}>
                    <time dateTime={date} aria-label={longDate(date)}>
                      <span>{Number(date.slice(-2))}</span> {shortMonthYear(date).slice(0, 3)}
                    </time>
                    {draft && <small>{writing.sample}</small>}
                  </div>
                  <div className={styles.words}>
                    {paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  {picture && (
                    <figure className={styles.print}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- locally sized image */}
                      <img
                        src={picture.src}
                        width={picture.width}
                        height={picture.height}
                        alt={picture.alt}
                        loading="lazy"
                        decoding="async"
                      />
                      <figcaption>{picture.caption}</figcaption>
                      <PictureView picture={picture} date={date} draft={draft} line={paragraphs[0]} />
                    </figure>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageMain>
  );
}
