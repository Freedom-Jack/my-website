import Link from 'next/link';
import { home } from '@content/pages/home';
import { site } from '@content/site';
import { Inscription } from '@/components/page/Inscription';
import { PageMain } from '@/components/page/PageMain';
import { Arrow } from '@/components/ui/Arrow';
import { Cover } from '@/components/ui/Cover';
import { Seal } from '@/components/ui/Seal';
import { Inline } from '@/lib/inline';
import { monthYear } from '@/lib/dates';
import { profilePageLd, websiteLd } from '@/lib/jsonld';
import { Flight } from './flight/Flight';
import { GamesCard } from './GamesCard';
import art from './game-art.json';
import styles from './home.module.css';

/** Where along his mountain each of Now's leaves looks (0 west to 100 east). */
const LOOK = [62, 84, 22];

/** Each game's picture, cut by tools/build-games.ts from the publisher's own art; a game without one has none. */
const ART: Partial<Record<string, { a: string; a2: string; t: string; s: string; focus: string }>> = art;

/**
 * With a mouse or a keyboard, the game pointed at shows its picture over the screen: it comes in washed in the
 * painting's ink and then takes its own colour (styles: home.module.css .art). One rule per game that has a
 * picture, written from the content (CSS cannot match a name to a name by itself). A picture is fetched only when its
 * game is first pointed at: until then it is not displayed, and a lazy image that is not displayed is not fetched.
 */
const pickCss = (slugs: string[]) =>
  slugs
    .map(
      (s) =>
        `[data-games]:has([data-pick="${s}"]:is(:hover,:focus-visible)) [data-art="${s}"]{display:block;opacity:1;filter:none;@starting-style{opacity:0;filter:var(--wash)}}`,
    )
    .join('');

/**
 * Home (/): his mountain, the river's source. His personal page (his word, 2026-11-26: "about me from a personal
 * website perspective ... non-work related"), and short: two things.
 *
 * The first screen is the painting, its inscription in the sky. On the paper:
 *   1  who he is: his name, signed with the seal, and his own few words about his life (what he does for a living,
 *      what he does with the rest of his time); under them the sword flight: his own mountain, and on it a small
 *      cultivator on a flying sword, out of the xianxia novels he reads, for the visitor to fly (flight/Flight);
 *   2  Games: one leaf across the page. At rest it holds a folding screen of his games, a panel each, cut from the
 *      publisher's own art and washed in ink; beside it the games he plays with others, each a way to Contact (the one
 *      place a page's body leads to another page, his word, 2026-12-01), then the console games he has played lately.
 *      A game pointed at opens its whole picture over the screen.
 * Now (what he builds for himself, then what he is building and exploring, each on a leaf that opens on a corner of
 * his mountain) is off for now, his word; it comes back when `now.lines` has lines again.
 * Everything else has its own page: the work is Work, the dates are the Résumé.
 * Every word: content/pages/home.ts.
 */
export function HomePage() {
  const { first, now, about, games } = home;
  const pictured = [...games.together, ...games.console].filter((g) => ART[g.slug]);
  const leaves = now.lines;
  return (
    <PageMain page="home" ld={[websiteLd(), profilePageLd()]}>
      <Inscription place="home" />

      {/* 1: who he is */}
      <section className={`row ${styles.who}`} aria-labelledby="name">
        <div className={styles.words}>
          <h1 className={`title title--name ${styles.name}`} id="name">
            {site.name}
            <Seal id="seal-carve-name" />
          </h1>
          <p className={`brush ${styles.verb}`}>
            <Inline text={first.me} />
          </p>
        </div>
        <Flight />
      </section>

      {/* Now: off for now (no lines) */}
      {leaves.length ? (
        <section className={`row sec ${styles.now}`} aria-labelledby="now-title">
          <header className="sec-head">
            <h2 className="sec-head__title" id="now-title">
              {now.title}
            </h2>
            <span className="sec-head__note">
              <time dateTime={now.month}>{monthYear(now.month)}</time>
            </span>
          </header>
          <p className={`say ${styles.nowLine}`}>
            <Inline text={about.paragraphs[2]!} />
          </p>
          <ul className={styles.leaves} role="list">
            {leaves.map((line, i) => (
              <li className="leaf reveal" key={line.label}>
                <Cover scene="home" x={LOOK[i % LOOK.length]!} zoom={230} ratio="16 / 7" />
                <div className="leaf__body">
                  <h3 className="leaf__title">{line.label}</h3>
                  <p className="soft">
                    <Inline text={line.text} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 2: the games he plays */}
      <section className={`row sec ${styles.games}`} aria-labelledby="games-title">
        <header className="sec-head">
          <h2 className="sec-head__title" id="games-title">
            {games.title}
          </h2>
          <span className="sec-head__note">
            <time dateTime={games.month}>{monthYear(games.month)}</time>
          </span>
        </header>
        <GamesCard className={`leaf reveal ${styles.card}`}>
          <style>{`@media (hover:hover){${pickCss(pictured.map((g) => g.slug))}}`}</style>
          <div className={styles.stage}>
            <div className={styles.screen} aria-hidden="true">
              {pictured.map((g) => (
                // eslint-disable-next-line @next/next/no-img-element -- cut at its size by tools/build-games.ts
                <img
                  key={g.slug}
                  className={styles.panel}
                  src={ART[g.slug]!.s}
                  width={136}
                  height={765}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
            {pictured.map((g) => {
              const a = ART[g.slug]!;
              return (
                // eslint-disable-next-line @next/next/no-img-element -- cut at its sizes by tools/build-games.ts
                <img
                  key={g.slug}
                  className={styles.art}
                  data-art={g.slug}
                  src={a.a}
                  srcSet={`${a.a} 680w, ${a.a2} 1360w`}
                  sizes="680px"
                  width={680}
                  height={383}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: a.focus }}
                />
              );
            })}
          </div>
          <div className="leaf__body">
            <p className="soft">
              <Inline text={games.line} />
            </p>
            <ul className={styles.together} role="list" aria-label={games.go}>
              {games.together.map((g) => (
                <li key={g.slug}>
                  <Link className={styles.game} href={`/contact/?game=${g.slug}`} prefetch={false} data-pick={g.slug}>
                    <Thumb src={ART[g.slug]?.t} className={styles.thumb} />
                    <span className={styles.gameName}>{g.name}</span>
                    <span className={styles.gameGo}>
                      <span className={styles.gameGoWords}>{games.go}</span>
                      <Arrow />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className={styles.lately}>
              <h3 className="label" id="lately-title">
                {games.lately}
              </h3>
              <ul className="chips" role="list" aria-labelledby="lately-title">
                {games.console.map((g) => (
                  <li className={`chip ${styles.chip}`} key={g.slug} data-pick={g.slug}>
                    {ART[g.slug] ? <Thumb src={ART[g.slug]!.t} className={styles.chipThumb} /> : null}
                    {g.name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </GamesCard>
      </section>
    </PageMain>
  );
}

/** A game's thumbnail, at the head of its line on a touch screen (where nothing is pointed at). */
function Thumb({ src, className }: { src: string | undefined; className: string }) {
  return (
    <span className={className} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- cut at its size by tools/build-games.ts
        <img src={src} width={128} height={72} alt="" loading="lazy" decoding="async" />
      ) : null}
    </span>
  );
}
