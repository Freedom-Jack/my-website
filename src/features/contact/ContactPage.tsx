import { contact } from '@content/pages/contact';
import { site } from '@content/site';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { CopyAddress } from '@/components/ui/CopyAddress';
import styles from './contact.module.css';

export function ContactPage() {
  const { ways } = contact;
  const profiles = [
    { label: ways.github, name: site.links.github.handle, href: site.links.github.url },
    { label: ways.linkedin, name: site.name, href: site.links.linkedin.url },
  ];

  return (
    <PageMain page="contact">
      <div className={`folio ${styles.letter}`}>
        <header className={styles.head}>
          <h1 className="folio-label">{contact.title}</h1>
          <p>
            {contact.intro.map((line, i) => (
              <span key={line}>
                {i ? ' ' : ''}
                {line}
              </span>
            ))}
          </p>
        </header>
        <div className={styles.addresses}>
          <section className={styles.mail}>
            <h2 className="visually-hidden">{ways.email}</h2>
            <p className={styles.address}>{site.email}</p>
            <a href={`mailto:${site.email}`}>
              {contact.compose}
              <Arrow />
            </a>
            <CopyAddress label={contact.copyEmail} value={site.email} />
          </section>
          {profiles.map(({ label, name, href }) => (
            <section key={href} className={styles.profile}>
              <h2 className="folio-label">
                {label}
                <span className={styles.destination} aria-hidden="true">
                  {href.replace(/^https:\/\/(www\.)?/, '')}
                </span>
              </h2>
              <a
                href={href}
                rel="me noopener"
                aria-label={contact.profile.replace('{name}', name).replace('{profile}', label)}
              >
                {name}
                <Arrow />
              </a>
              <CopyAddress label={contact.copyProfile.replace('{profile}', label)} value={href} />
            </section>
          ))}
        </div>
      </div>
    </PageMain>
  );
}
