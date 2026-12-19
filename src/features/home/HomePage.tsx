import { home } from '@content/pages/home';
import { coverChoice } from '@content/personal';
import { site } from '@content/site';
import { inscriptions } from '@content/inscriptions';
import { Emphasis, Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Seal } from '@/components/ui/Seal';
import { monthYear } from '@/lib/dates';
import { profilePageLd, websiteLd } from '@/lib/jsonld';
import { GameShelf } from './GameShelf';
import art from './game-art.json';
import styles from './home.module.css';
import { Swept } from './Swept';
import { Written } from './Written';
import { READ, SWEEP, SWEPT, WRITTEN } from './piece';

const { games } = home;
const pictures = [...games.together, ...games.console].map(({ name, slug, credit }) => {
  const picture = art[slug as keyof typeof art];
  return {
    name,
    slug,
    credit,
    ...(picture && { strip: picture.s, cover: picture.a, large: picture.a2 }),
  };
});

/**
 * Home. Under the painting its piece is written as the page arrives (./Written): the poem's two lines across the
 * room, the sky left to the painting and the line's English the writing's caption; or the line's last two words
 * as a title, the inscription staying in the sky and the shelf beside it. His name is the page's heading, set as a
 * painter signs: small, at the writing's end.
 */
export function HomePage() {
  const line = inscriptions.lines.home;
  // (the sweep paints a few words of its own under the painting; the poem then stands in the sky, as with the title)
  const poem = WRITTEN === 'poem' && !SWEEP;
  const read = `${inscriptions.alt.split(',')[0]}: ${SWEEP ? SWEPT.read : READ[WRITTEN](line.pinyin)}`;
  return (
    <PageMain page="home" ld={[websiteLd(), profilePageLd()]}>
      {poem ? null : <Inscription place="home" />}
      <div className={`folio ${styles.front}`} data-written={SWEEP ? 'sweep' : WRITTEN}>
        <header className="open open--written">
          <span className="open__at" aria-hidden="true" />
          {SWEEP ? <Swept alt={read} /> : <Written piece={WRITTEN} alt={read} />}
          <div className="written__by open-with">
            {poem ? (
              <p className="written__en">
                {line.en.map((words) => (
                  <span key={words}>
                    <Emphasis line={words} />
                  </span>
                ))}
                <cite>{inscriptions.from}</cite>
              </p>
            ) : null}
            <div className="written__sign">
              <h1 className="open__name" id="name">
                {site.name}
              </h1>
              {poem ? <Seal /> : null}
            </div>
          </div>
        </header>
        <section className={`${poem || SWEEP ? '' : 'open-rise '}${styles.collection}`} aria-labelledby="games-title">
          <GameShelf
            note={coverChoice}
            title={games.title}
            date={<time dateTime={games.month}>{monthYear(games.month)}</time>}
            games={pictures}
            split={games.together.length}
            groups={[games.go, games.lately]}
          />
        </section>
      </div>
    </PageMain>
  );
}
