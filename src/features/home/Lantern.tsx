'use client';

import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { coverActions as words } from '@content/actions';
import { retryArtwork } from '@content/pages/shelf';
import { revealArtwork } from '@/components/ui/reveal-artwork';
import { afterFirstScreen } from '@/features/chrome/first-screen';
import { quiet } from '@/features/chrome/still';
import { spareTransfers } from '@/features/landscape/probe';
import { ArtworkDetail, type Browsing } from './ArtworkDetail';
import {
  type Grip,
  type Rotor,
  advance,
  apothem,
  follow,
  grab,
  heading,
  hold,
  nudge,
  panelOf,
  release,
  rest,
  seek,
  settled,
  turnTo,
} from './rotor';
import styles from './lantern.module.css';

type Game = { slug: string; name: string; credit: string; strip: string; cover: string; large?: string };

/** The eye stands this many panel widths in front of the facing panel. The stylesheet draws with the same number. */
const EYE = 7.5;
/** A finger must travel this far sideways before the drum is in the hand, so a tap stays a tap. */
const SLACK = 6;
/** The throw is the drum's speed over the last of the drag, in milliseconds. */
const THROW_WINDOW = 90;
const never = () => () => {};

function Artwork({ game, browse, retry }: { game: Game; browse?: Browsing; retry: () => void }) {
  const [picture, setPicture] = useState<'loading' | 'ready' | 'failed'>('loading');
  if (picture === 'failed') {
    return (
      <div className={styles.missing}>
        <span role="status">{words.missing}</span>
        <button
          type="button"
          onClick={() => {
            retry();
            setPicture('loading');
          }}
        >
          {retryArtwork}
        </button>
      </div>
    );
  }
  return (
    <div className={styles.window} aria-busy={picture === 'loading'}>
      {picture === 'loading' && (
        <span className={styles.loading} role="status">
          {words.loading}
        </span>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- publisher cuts, already sized and fingerprinted */}
      <img
        className={styles.cover}
        src={game.cover}
        srcSet={game.large ? `${game.cover} 680w, ${game.large} 1360w` : undefined}
        sizes="(max-width: 42rem) min(89vw, 440px), (max-width: 68rem) 46vw, min(30vw, 440px)"
        width="680"
        height="383"
        alt={words.alt.replace('{name}', game.name)}
        data-art={game.slug}
        onLoad={() => setPicture('ready')}
        onError={() => setPicture('failed')}
      />
      {picture === 'ready' && (
        <ArtworkDetail
          browse={browse}
          name={game.name}
          credit={game.credit}
          src={game.cover}
          large={game.large}
          slug={game.slug}
        />
      )}
    </div>
  );
}

export function Lantern({
  note,
  games,
  split,
  groups,
  title,
  date,
  first,
}: {
  note: string;
  title: string;
  date: ReactNode;
  games: Game[];
  split: number;
  groups: string[];
  /** The panel that faces the reader before anything is touched. */
  first: string;
}) {
  const sides = games.length;
  const start = Math.max(
    0,
    games.findIndex((game) => game.slug === first),
  );
  // The panel that has come to rest facing the reader: null while the drum is turning.
  const [lit, setLit] = useState<number | null>(start);
  // The panel a key would act on: the one facing, or the one it is going to.
  const [stop, setStop] = useState(start);
  // The game whose words and art are shown. It changes only when the drum rests.
  const [shown, setShown] = useState(start);
  const [open, setOpen] = useState(false);
  // In the page before scripts run the lantern stands still; once they have, it can be handled.
  const ready = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const [round, setRound] = useState(0);

  const shelf = useRef<HTMLDivElement>(null);
  const drum = useRef<HTMLDivElement>(null);
  const rotor = useRef<Rotor>(rest(start));
  const frame = useRef(0);
  const clock = useRef(0);
  const hand = useRef<{
    id: number;
    x: number;
    y: number;
    grip: Grip;
    held: boolean;
    caught: boolean;
    trail: { t: number; at: number }[];
  } | null>(null);
  const swallow = useRef(false);
  const wanted = useRef(true);
  const picture = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  // Opened by the reader: bring the art into the window, without taking the lantern out of reach.
  useLayoutEffect(() => {
    if (!open || !asked.current || !picture.current) return;
    asked.current = false;
    revealArtwork(picture.current);
  }, [open]);

  const draw = useCallback(() => {
    drum.current?.style.setProperty('--at', String(rotor.current.at));
  }, []);

  // The drum has come to rest: light the panel, say its name, and leave nothing running.
  const arrive = useCallback(() => {
    const panel = panelOf(rotor.current.at, sides);
    // Keep the angle small: the same panel, the same picture.
    rotor.current = rest(panel);
    draw();
    setLit(panel);
    setStop(panel);
    setShown(panel);
    const faces = drum.current;
    if (faces?.contains(document.activeElement)) {
      faces.querySelectorAll<HTMLElement>('[data-panel]')[panel]?.focus({ preventScroll: true });
    }
  }, [draw, sides]);

  const run = useCallback(() => {
    if (frame.current) return;
    if (rotor.current.mode === 'rest') return arrive();
    if (quiet()) {
      rotor.current = settled(rotor.current);
      return arrive();
    }
    setLit(null);
    clock.current = performance.now();
    const beat = (now: number) => {
      rotor.current = advance(rotor.current, (now - clock.current) / 1000);
      clock.current = now;
      draw();
      if (rotor.current.mode === 'rest') {
        frame.current = 0;
        arrive();
      } else frame.current = requestAnimationFrame(beat);
    };
    frame.current = requestAnimationFrame(beat);
  }, [arrive, draw]);

  const halt = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);

  useEffect(() => halt, [halt]);

  // The strips wait for the first screen, as the folded screen's did (the boot script's `games-wait`).
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('games-wait')) return;
    return afterFirstScreen(() => {
      if (!spareTransfers() && document.visibilityState === 'visible') root.classList.remove('games-wait');
    });
  }, []);

  // Where there is room beside the lantern, the lit game's art stands there once the lantern is in view.
  useEffect(() => {
    const node = shelf.current;
    const room = matchMedia('(min-width: 68.01rem) and (min-height: 40.01rem)');
    if (!node || !room.matches || spareTransfers()) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        if (wanted.current) setOpen(true);
      },
      { threshold: 0.35 },
    );
    seen.observe(node);
    return () => seen.disconnect();
  }, []);

  /** A window position, as the drum's law counts it: panel widths from the pivot, on the plane through the pivot. */
  function across(clientX: number) {
    // The scene is flat on the page; the drum inside it is the thing in perspective.
    const box = drum.current!.parentElement!.getBoundingClientRect();
    const width = drum.current!.offsetWidth;
    return (((clientX - (box.left + box.width / 2)) / width) * (EYE + apothem(sides))) / EYE;
  }
  const eye = EYE + apothem(sides);

  function go(to: Rotor, focus = true) {
    rotor.current = to;
    const next = panelOf(heading(to), sides);
    setStop(next);
    if (focus) drum.current?.querySelectorAll<HTMLElement>('[data-panel]')[next]?.focus({ preventScroll: true });
    run();
  }

  function press(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const moving = rotor.current.mode !== 'rest';
    if (moving) {
      // A hand on a turning drum stops it.
      halt();
      rotor.current = hold(rotor.current);
    }
    swallow.current = false;
    hand.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      grip: grab(across(event.clientX), rotor.current.at, sides, eye),
      held: false,
      caught: moving,
      trail: [{ t: event.timeStamp, at: rotor.current.at }],
    };
  }

  function drag(event: ReactPointerEvent<HTMLDivElement>) {
    const now = hand.current;
    if (!now || now.id !== event.pointerId) return;
    if (!now.held) {
      const dx = Math.abs(event.clientX - now.x);
      if (dx < Math.max(SLACK, Math.abs(event.clientY - now.y) * 1.2)) return;
      now.held = true;
      // Take hold where the finger is now, so the paper does not jump by the slack.
      now.grip = grab(across(event.clientX), rotor.current.at, sides, eye);
      rotor.current = hold(rotor.current);
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.setAttribute('data-held', '');
      setLit(null);
    }
    rotor.current = turnTo(rotor.current, follow(now.grip, across(event.clientX), sides, eye, rotor.current.at));
    now.trail.push({ t: event.timeStamp, at: rotor.current.at });
    if (now.trail.length > 8) now.trail.shift();
    draw();
  }

  function letGo(event: ReactPointerEvent<HTMLDivElement>, thrown: boolean) {
    const now = hand.current;
    if (!now || now.id !== event.pointerId) return;
    hand.current = null;
    event.currentTarget.removeAttribute('data-held');
    if (!now.held && !now.caught) return;
    swallow.current = true;
    let speed = 0;
    if (thrown && now.held) {
      const last = now.trail[now.trail.length - 1];
      const from = now.trail.find((sample) => last.t - sample.t <= THROW_WINDOW) ?? last;
      // A finger that stopped before it lifted throws nothing.
      if (last.t > from.t && event.timeStamp - last.t < 60) speed = ((last.at - from.at) / (last.t - from.t)) * 1000;
    }
    go(release(hold(rotor.current), speed), false);
  }

  function choose(index: number, pointer: boolean) {
    // The click that ends a drag, or that stopped a turning drum, is not a choice. A key's click always is.
    const spent = swallow.current && pointer;
    swallow.current = false;
    if (spent) return;
    if (rotor.current.mode === 'rest' && index === panelOf(rotor.current.at, sides)) {
      wanted.current = !open;
      asked.current = !open;
      setOpen(!open);
      return;
    }
    go(seek(rotor.current, index, sides));
  }

  function keys(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key] as 1 | -1 | undefined;
    if (by) {
      event.preventDefault();
      // A held key keeps it turning at the pace it can follow, never a pile of steps.
      const lead = (heading(rotor.current) - rotor.current.at) * by;
      if (event.repeat && lead > 0.6) return;
      go(nudge(rotor.current, by));
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      go(seek(rotor.current, event.key === 'Home' ? 0 : sides - 1, sides));
    }
  }

  const browse: Browsing = {
    neighbour: (direction) => games[(shown + direction + sides) % sides]!,
    choose: (direction) => go(nudge(rotor.current, direction), false),
  };

  const game = games[shown]!;
  const featured = games.find((item) => item.slug === first);
  const at = featured ? note.indexOf(featured.name) : -1;

  return (
    <>
      <p className={styles.choice}>
        {ready && featured && at >= 0 ? (
          <>
            {note.slice(0, at)}
            <button
              type="button"
              data-cover-note=""
              aria-label={words.show.replace('{name}', featured.name)}
              onClick={() => {
                wanted.current = true;
                asked.current = !open;
                setOpen(true);
                go(seek(rotor.current, games.indexOf(featured), sides));
                if (open && picture.current) revealArtwork(picture.current);
              }}
            >
              {featured.name}
            </button>
            {note.slice(at + featured.name.length)}
          </>
        ) : (
          note
        )}
      </p>
      <div
        className={styles.shelf}
        data-games=""
        data-ready={ready || undefined}
        data-open={open || undefined}
        data-turning={lit === null || undefined}
        style={{ '--sides': sides } as CSSProperties}
        ref={shelf}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open) return;
          event.preventDefault();
          wanted.current = false;
          setOpen(false);
          drum.current?.querySelectorAll<HTMLElement>('[data-panel]')[stop]?.focus({ preventScroll: true });
        }}
      >
        <header className="section-rule">
          <h2 className="section-name" id="games-title">
            {title}
          </h2>
          {date}
          <span className={styles.tap} aria-hidden="true">
            {ready ? words.browse : words.tap}
          </span>
        </header>
        <div className={styles.stage}>
          <div className={styles.lantern} data-lit={lit !== null || undefined}>
            <span className={styles.cord} aria-hidden="true" />
            <svg className={styles.cap} viewBox="0 0 290 74" aria-hidden="true" focusable="false">
              <path
                className={styles.knot}
                d="M145 3c4.6 0 8 3.2 8 7.4 0 3-1.6 5.4-4 6.6l1.6 6.5h-11.2l1.6-6.5c-2.4-1.2-4-3.6-4-6.6 0-4.2 3.400-7.4 8-7.400z"
              />
              <path d="M112 30c-28 3-58 16-99 18.500l-4.500-3.500c-0.800 5.500 1.200 10.500 5.500 13.500 5 3 10.500 4.500 17 4.500h228c6.500 0 12-1.500 17-4.500 4.300-3 6.300-8 5.500-13.500l-4.500 3.500c-41-2.500-71-15.500-99-18.500l-6-7.500h-54z" />
              <path className={styles.collar} d="M33 66h224v8h-224z" />
            </svg>
            <div className={styles.scene}>
              <div
                className={styles.drum}
                ref={drum}
                role={ready ? 'toolbar' : 'group'}
                aria-label={words.label}
                aria-orientation={ready ? 'horizontal' : undefined}
                style={{ '--at': start } as CSSProperties}
                onPointerDown={press}
                onPointerMove={drag}
                onPointerUp={(event) => letGo(event, true)}
                onPointerCancel={(event) => letGo(event, false)}
                onKeyDown={keys}
              >
                {games.map((item, index) => (
                  <button
                    key={item.slug}
                    type="button"
                    className={styles.face}
                    style={{ '--i': index } as CSSProperties}
                    data-panel={item.slug}
                    data-lit={lit === index || undefined}
                    data-wide={item.slug === 'phantom-blade-zero' || undefined}
                    aria-label={(index === lit && open ? words.close : words.show).replace('{name}', item.name)}
                    aria-expanded={index === stop ? open : undefined}
                    aria-controls={index === stop && open ? 'opened-cover' : undefined}
                    tabIndex={index === stop ? 0 : -1}
                    // What does nothing without a script is not offered as a control before it runs.
                    disabled={!ready}
                    onClick={(event) => choose(index, event.detail > 0)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- pre-cut narrow lantern panels */}
                    <img
                      src={item.strip}
                      width={item.slug === 'phantom-blade-zero' ? 170 : 136}
                      height="765"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                  </button>
                ))}
              </div>
            </div>
            <svg className={styles.foot} viewBox="0 0 290 150" aria-hidden="true" focusable="false">
              <path className={styles.collar} d="M33 0h224v7h-224z" />
              <path d="M25 7h240c1 5-1.500 9.500-6 12-22 9-58 13.500-96 14.500l-4 6.500h-28l-4-6.500c-38-1-74-5.500-96-14.500-4.500-2.500-7-7-6-12z" />
              <path
                className={styles.knot}
                d="M145 42c4.400 0 7.500 3 7.500 6.800 0 2.800-1.500 5-3.800 6.200l1.300 5h-10l1.300-5c-2.300-1.200-3.800-3.400-3.800-6.200 0-3.800 3.100-6.800 7.500-6.800z"
              />
              <path
                className={styles.tassel}
                d="M139 61h12l2.500 86-3.200-9-1.800 12-2.300-11-2.200 11-2-12-3.200 9z"
              />
            </svg>
          </div>
          <ol className={styles.names} role="list">
            {games.map((item, index) => {
              const [publisher, ...source] = item.credit.split(' · ');
              return (
                <li key={item.slug} data-shown={index === shown || undefined} data-name={item.slug}>
                  <strong>{item.name}</strong>
                  <span className={styles.byline}>
                    {publisher}
                    <span>{groups[index < split ? 0 : 1]}</span>
                  </span>
                  <span className={styles.source}>{source.join(' · ')}</span>
                </li>
              );
            })}
          </ol>
          {open && (
            <div className={styles.art} id="opened-cover" ref={picture}>
              <Artwork
                key={`${game.slug}-${round}`}
                game={game}
                browse={browse}
                retry={() => setRound((count) => count + 1)}
              />
              <button
                type="button"
                className={styles.close}
                data-close=""
                onClick={() => {
                  wanted.current = false;
                  setOpen(false);
                  drum.current?.querySelectorAll<HTMLElement>('[data-panel]')[stop]?.focus({ preventScroll: true });
                }}
              >
                {words.close}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
