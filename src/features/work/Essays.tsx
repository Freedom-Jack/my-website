import { work } from '@content/pages/work';
import { minutes } from '@/features/writing/parts';
import { EssayReader } from './EssayReader';
import { site } from '@content/site';
import { allNotes, loadNote } from '@/features/writing/notes';
import { componentsFor } from '@/features/writing/mdx';
import { CopyAddress } from '@/components/ui/CopyAddress';
import { longDate } from '@/lib/dates';
import styles from '@/features/projects/projects.module.css';

/** One MDX source for the in-place reader and the original bookmarked address. */
export async function Essays() {
  const notes = (await allNotes()).filter((note) => !note.draft);
  if (notes.length === 0) return null;
  return (
    <section className={styles.essays} aria-labelledby="essays-title">
      <h2 className="section-name" id="essays-title">
        {work.writing}
      </h2>
      <div>
        {await Promise.all(
          notes.map(async (meta) => {
            const { Body } = await loadNote(meta.slug);
            return (
              <EssayReader
                key={meta.slug}
                id={`essay-${meta.slug}`}
                sections={meta.sections}
                duration={minutes(meta)}
                copy={<CopyAddress label={work.copyArticle} subject={meta.title} value={site.url + meta.href} />}
                heading={
                  <>
                    <summary>
                      <span>{meta.title}</span>
                      <time dateTime={meta.published}>{longDate(meta.published)}</time>
                    </summary>
                    {meta.modified && meta.modifiedNote && (
                      <p className={styles.revised}>
                        {meta.modifiedNote} <time dateTime={meta.modified}>{longDate(meta.modified)}</time>
                      </p>
                    )}
                  </>
                }
              >
                <Body components={componentsFor(meta)} />
              </EssayReader>
            );
          }),
        )}
      </div>
    </section>
  );
}
