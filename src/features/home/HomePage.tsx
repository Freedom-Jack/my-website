import { home } from '@content/pages/home';
import { site } from '@content/site';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Inline } from '@/lib/inline';
import { monthYear } from '@/lib/dates';
import { profilePageLd, websiteLd } from '@/lib/jsonld';
import art from './game-art.json';
import { GameShelf, type Game } from './GameShelf';
import { Swords } from './swords/Swords';
import styles from './home.module.css';

/** Each game's picture, cut by tools/build-games.ts from the publisher's own art; a game without one has none. */
const ART: Partial<Record<string, { a: string; a2: string; focus: string }>> = art;

/** The picture Games rests on: a game he plays with others, its heroine beside its title. */
const REST = 'wuthering-waves';

/**
 * Home (/): his mountain, the river's source. His personal page, and short: his name, two things, nothing else.
 *
 *   the sky    the painting, tall, and in its sky the sword formation (./swords): a small cultivator on a flying
 *              sword, out of the xianxia novels he reads, with a wheel of swords round him. A hand in the sky calls
 *              the rest of his swords up out of the mist, and they follow it as one river of blades. The painting's
 *              inscription stands beside him;
 *   the head   his name, and beside it his own few words about his life; under them, what the swordsman is and how
 *              to call him;
 *   Games      the games he plays, on a sheet of ink (./GameShelf): the ones he plays with others, each a way to
 *              Contact (the one place a page's body leads to another page, his word); the console games he has
 *              played lately, named only; and one plate, which shows the taken game's own art.
 * Everything else has its own page: the work is Projects, the dates are the Résumé.
 * Every word: content/pages/home.ts.
 */
export function HomePage() {
  const { first, games, swords } = home;
  const game = (g: { name: string; slug: string }): Game => {
    const a = ART[g.slug];
    return { name: g.name, slug: g.slug, art: a ? { a: a.a, a2: a.a2, focus: a.focus } : undefined };
  };
  const together = games.together.map(game);
  const lately = games.console.map(game);
  const rest = [...together, ...lately].find((g) => g.slug === REST && g.art) ?? together.find((g) => g.art);
  return (
    <PageMain page="home" ld={[websiteLd(), profilePageLd()]}>
      <Swords />
      <Inscription place="home">
        <h1 className="title title--name" id="name">
          {site.name}
        </h1>
        <p className="deck">
          <Inline text={first.me} />
        </p>
        <p className={styles.sky}>
          <span data-hand="pointer">{swords.hint}</span>
          <span data-hand="touch">{swords.hintTouch}</span>
        </p>
      </Inscription>

      {/* the games he plays */}
      <section className={styles.games} aria-labelledby="games-title">
        <div className="row">
          <header className={styles.gamesHead}>
            <h2 className={styles.gamesTitle} id="games-title">
              {games.title}
            </h2>
            <p className={styles.gamesLine}>
              <Inline text={games.line} />
            </p>
            <time className={styles.gamesWhen} dateTime={games.month}>
              {monthYear(games.month)}
            </time>
          </header>
          <GameShelf
            together={together}
            lately={lately}
            words={{ go: games.go, lately: games.lately }}
            rest={rest?.slug ?? ''}
          />
        </div>
      </section>
    </PageMain>
  );
}
