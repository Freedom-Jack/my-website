import { about } from '@content/pages/about';
import { inscriptions } from '@content/inscriptions';
import { Surname } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Seal } from '@/components/ui/Seal';
import styles from './about.module.css';

const { signature, outside } = about;
const marks = ['seal', 'xu', 'xing'] as const;

function Name({ line }: { line: string }) {
  const surname = signature.seal.reading;
  const start = line.indexOf(surname);
  if (start < 0) return line;
  return (
    <>
      {line.slice(0, start)}
      <span className={styles.family}>{surname}</span>
      {line.slice(start + surname.length)}
    </>
  );
}

/** The two brush details come from adjacent squares on the original sheet. */
function Detail({ mark }: { mark: (typeof marks)[number] }) {
  if (mark === 'seal') return <Seal />;
  if (mark === 'xu') return <Surname />;
  return (
    <svg viewBox="10 643 108 108" focusable="false">
      <image href={inscriptions.lines.home.src} width="244" height="870" />
    </svg>
  );
}

/** Native radios work before hydration and with scripts off. Each description
 * gives the location that the red circle shows to a sighted reader. */
function Signature() {
  return (
    <figure className={styles.plate}>
      <div className={styles.study}>
        <fieldset className={styles.choices}>
          <legend>{signature.guide}</legend>
          {marks.map((mark) => (
            <label key={mark} className={styles.choice}>
              <input
                type="radio"
                name="inscription"
                data-reading-mark={mark}
                value={mark}
                defaultChecked={mark === 'xu'}
                aria-describedby={`location-${mark}`}
              />
              <span className={styles.sample} aria-hidden="true">
                <Detail mark={mark} />
              </span>
              <span className={styles.reading} lang={mark === 'seal' ? undefined : 'zh-Latn'}>
                {signature[mark].reading}
              </span>
              <span className={styles.meaning}>{signature[mark].meaning}</span>
              <span id={`location-${mark}`} hidden>
                {signature[mark].location}
              </span>
            </label>
          ))}
        </fieldset>
        <svg className={styles.origin} viewBox="-44 0 300 870" aria-hidden="true" focusable="false">
          <image href={inscriptions.lines.home.src} width="244" height="870" />
          <path d="M-26 593q4-17 18-10t-2 20Q-26 605-26 593Z" fill="var(--cinnabar)" />
          <path className={styles.circle} d="M72 545C124 545 125 633 72 641C14 650-9 571 43 546Q65 536 91 549" />
        </svg>
      </div>
      <figcaption>
        {signature.line[0]}
        <i lang="zh-Latn">
          <span className={styles.xu}>{signature.xu.reading}</span>{' '}
          <span className={styles.xing}>{signature.xing.reading}</span>
        </i>
        {signature.line[1]}
      </figcaption>
    </figure>
  );
}

/** The person comes first in the document, for the eye, a keyboard and a screen reader.
 * The marks in the poem follow as something to find. */
export function AboutPage() {
  return (
    <PageMain page="about">
      <div className={`folio ${styles.intro}`}>
        <header className={styles.head}>
          <h1 className="folio-label" id="about-title">
            {about.title}
          </h1>
          <p>
            <Name line={about.hello[0]!} /> <i>{about.hello[1]}</i>
          </p>
        </header>
        <p className={styles.copy}>{[outside.line, outside.game, outside.invite].filter(Boolean).join(' ')}</p>
        <Signature />
      </div>
    </PageMain>
  );
}
