import { home } from '@content/pages/home';
import { coverChoice, interests } from '@content/personal';
import { site } from '@content/site';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Inline } from '@/lib/inline';
import { monthYear } from '@/lib/dates';
import { profilePageLd, websiteLd } from '@/lib/jsonld';
import { GameShelf } from './GameShelf';
import art from './game-art.json';
import styles from './home.module.css';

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

export function HomePage() {
  return (
    <PageMain page="home" ld={[websiteLd(), profilePageLd()]}>
      <Inscription place="home" />
      <div className={`folio ${styles.front}`}>
        <header className={styles.opening}>
          <h1 id="name">{site.name}</h1>
          <p className={styles.interests}>
            <Inline text={interests} />
          </p>
        </header>
        <section className={styles.collection} aria-labelledby="games-title">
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
