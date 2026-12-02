import { contact } from '@content/pages/contact';
import { resumePage } from '@content/pages/resume';
import { site } from '@content/site';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { Inline } from '@/lib/inline';
import { CopyEmail } from './CopyEmail';
import styles from './contact.module.css';

/**
 * The résumé's PDF, where the Résumé says it lives (`resumePage.pdfHref`: his own career-kit PDF, his call,
 * 2026-12-02), else the site's own /resume.pdf. Read loosely, so this page follows whichever the Résumé holds.
 */
const pdfHref = (resumePage as Record<string, unknown>).pdfHref;
const RESUME_PDF = typeof pdfHref === 'string' ? pdfHref : '/resume.pdf';

/**
 * Contact (/contact/): the ferry crossing, the end of the scroll.
 *
 * The title on the paper under the painting; under it one sheet, the whole page: at its left the invitation in the
 * ink face, and at its foot the one line about answering; at its right every way to reach him, a ruled row each
 * (its name, the address itself, and what a press does: copy, or leave for the profile, or open the PDF). The
 * whole row is the link. The résumé's row opens the Résumé's own PDF, in the Résumé's own words. Nothing follows
 * Contact: the tail comes next. No form, no city.
 * Words: content/pages/contact.ts; the address and the profiles: content/site.ts.
 */
export function ContactPage() {
  const links = [
    { label: contact.ways.linkedin, text: site.name, href: site.links.linkedin.url, out: true },
    { label: contact.ways.github, text: site.links.github.handle, href: site.links.github.url, out: true },
    { label: contact.ways.resume, text: resumePage.pdf, href: RESUME_PDF, out: /^https?:/.test(RESUME_PDF) },
  ];
  return (
    <PageMain page="contact">
      <Inscription>
        <h1 className="title" id="contact-title">
          {contact.title}
        </h1>
      </Inscription>

      <section className={`row ${styles.page}`} aria-labelledby="contact-title">
        <div className={`leaf ${styles.sheet}`}>
          <div className={styles.note}>
            <p className={`brush ${styles.intro}`}>
              <Inline text={contact.intro} />
            </p>
            <p className={`small soft ${styles.response}`}>{contact.response}</p>
          </div>

          <dl className={styles.ways}>
            <div className={styles.way}>
              <dt className="label">{contact.ways.email}</dt>
              <dd>
                <a href={`mailto:${site.email}`}>{site.email}</a>
                <CopyEmail email={site.email} label={contact.copy.label} done={contact.copy.done} />
              </dd>
            </div>
            {links.map((l) => (
              <div className={styles.way} key={l.href}>
                <dt className="label">{l.label}</dt>
                <dd>
                  <a href={l.href} type={l.out ? undefined : 'application/pdf'}>
                    {l.text}
                    <span className={l.out ? `${styles.go} ${styles.out}` : styles.go}>
                      <Arrow />
                    </span>
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </PageMain>
  );
}
