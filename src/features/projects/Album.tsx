'use client';

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Arrow } from '@/components/ui/Arrow';
import { afterFirstScreen } from '@/features/chrome/first-screen';
import { quiet } from '@/features/chrome/still';
import type { Figure } from './source';
import styles from './projects.module.css';

/**
 * The album of open projects (Projects' first part): every project in a compact index, and one leaf open at a time.
 *   - a wide window: three parts on the page's twelve columns. The index at the left (a ruled list: a project's
 *     name, where it stands, its last commit); the open project's picture in the middle, with what the picture shows
 *     under it; its name, its line, its facts and its ways out at the right. Passing the pointer over a row, or
 *     focusing it, opens its leaf (the arrow keys walk the index). The leaves lie on one another there, so the album
 *     is as tall as its tallest leaf whichever is open, and nothing moves under the pointer as the leaves change;
 *   - a narrow window: the index alone, the open leaf unfolded under its row; a press on a row opens it and the row
 *     keeps its place under the finger;
 *   - without script: every leaf is shown under its row (the <noscript> rules at the end).
 * Over the index its name and when the list was read (`head`); its last row can be a way out (`foot`): the page's
 * to his GitHub, for the tour of the rest.
 * A picture moves once when its leaf is open and it is in the window, then rests: a drawing draws itself in, a film
 * plays through twice. Where nothing may move (reduced motion, "Still the landscape") it is its still, and only the
 * control on the plate starts it. A film is fetched only when it is about to play, and never on a data-saving
 * connection unless asked. A picture that stands in the page's first window waits for the first screen to be done
 * (the page has loaded, and a beat), so its film never takes a share of the painting's and the fonts' line. Nothing
 * runs when nothing moves.
 *
 * Every word comes in as a prop: the page's own from content/pages/work.ts, a project's from its showcase.
 */
export interface Leaf {
  repo: string;
  title: string;
  line: string;
  /** where it stands, as the page says it; null for a pinned project with no showcase */
  stateLabel: string | null;
  /** the row's date: "Dec 1" */
  when: string;
  /** over the leaf's facts: its state, its latest tag, the year it began */
  kick: string[];
  /** its language, its licence, its last commit */
  facts: string[];
  url: string;
  links: { try: string | null; read: string | null };
  figure: Figure | null;
}
export interface AlbumWords {
  repo: string;
  try: string;
  about: string;
  control: { play: string; pause: string; again: string };
}

const WIDE = '(min-width: 62rem)';

export function Album({
  leaves,
  words,
  head,
  foot,
}: {
  leaves: Leaf[];
  words: AlbumWords;
  /** over the index: the part's name (the section's heading, `id`) and a note at the row's end */
  head: { id: string; title: string; note: string };
  /** the index's last row: a way out, the whole row its link */
  foot?: { label: string; href: string };
}) {
  const [open, setOpen] = useState(0);
  /** the leaves that have been opened: a picture is fetched only once its leaf has been looked at */
  const [looked, setLooked] = useState(() => new Set([0]));
  const rows = useRef<Array<HTMLButtonElement | null>>([]);
  /** a narrow window: where the pressed row stood before the leaf above it folded away */
  const keep = useRef<{ i: number; top: number } | null>(null);
  const intent = useRef(0);

  const choose = (i: number) => {
    if (i === open) return;
    const el = rows.current[i];
    if (el && !matchMedia(WIDE).matches) keep.current = { i, top: el.getBoundingClientRect().top };
    setOpen(i);
    setLooked((was) => (was.has(i) ? was : new Set(was).add(i)));
  };

  useLayoutEffect(() => {
    const k = keep.current;
    keep.current = null;
    const el = k ? rows.current[k.i] : null;
    if (!k || !el) return;
    window.scrollBy(0, el.getBoundingClientRect().top - k.top);
    const leaf = document.getElementById(el.getAttribute('aria-controls') ?? '');
    if (leaf && leaf.getBoundingClientRect().bottom > innerHeight)
      window.scrollTo({ top: scrollY + el.getBoundingClientRect().top - 76, behavior: quiet() ? 'auto' : 'smooth' });
  }, [open]);

  useEffect(() => () => clearTimeout(intent.current), []);

  return (
    <div className={styles.album} style={{ '--rows': leaves.length } as CSSProperties}>
      <div className={`ledger__head ${styles.head}`}>
        <h2 id={head.id}>{head.title}</h2>
        <span>{head.note}</span>
      </div>
      {leaves.map((p, i) => (
        <div className={styles.item} key={p.repo}>
          <h3 className={styles.rowHead}>
            <button
              ref={(el) => {
                rows.current[i] = el;
              }}
              className={`ledger__row ${styles.row}`}
              type="button"
              id={`row-${p.repo}`}
              aria-expanded={i === open}
              aria-controls={`leaf-${p.repo}`}
              onClick={() => choose(i)}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse' || !matchMedia(WIDE).matches) return;
                clearTimeout(intent.current);
                intent.current = window.setTimeout(() => choose(i), 110);
              }}
              onPointerLeave={() => clearTimeout(intent.current)}
              onFocus={(e) => {
                if (matchMedia(WIDE).matches && e.currentTarget.matches(':focus-visible')) choose(i);
              }}
              onKeyDown={(e) => {
                const to =
                  e.key === 'ArrowDown'
                    ? i + 1
                    : e.key === 'ArrowUp'
                      ? i - 1
                      : e.key === 'Home'
                        ? 0
                        : e.key === 'End'
                          ? leaves.length - 1
                          : -1;
                if (to < 0 || to >= leaves.length) return;
                e.preventDefault();
                rows.current[to]?.focus();
                choose(to);
              }}
            >
              <span className={styles.name}>{p.title}</span>
              <span className={styles.state}>{p.stateLabel}</span>
              <span className={styles.when}>{p.when}</span>
            </button>
          </h3>
          <article className={styles.leaf} id={`leaf-${p.repo}`} aria-labelledby={`row-${p.repo}`} hidden={i !== open}>
            <div className={styles.shown}>
              <div className={styles.plate}>
                {!p.figure ? (
                  <p className={styles.plateWords}>{p.line || p.title}</p>
                ) : looked.has(i) ? (
                  <Picture figure={p.figure} active={i === open} words={words.control} />
                ) : (
                  // (not looked at yet: nothing is fetched; without script, its still)
                  <noscript>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a project's own picture, served as it is */}
                    <img className={styles.media} data-kind={p.figure.kind} src={p.figure.still} alt={p.figure.alt} />
                  </noscript>
                )}
              </div>
              {p.figure?.caption ? <p className={styles.cap}>{p.figure.caption}</p> : null}
            </div>
            <div className={styles.body}>
              <p className={styles.title}>{p.title}</p>
              {p.line ? <p className={styles.line}>{p.line}</p> : null}
              <p className={styles.kick}>
                {p.kick.map((k) => (
                  <span key={k}>{k}</span>
                ))}
              </p>
              <p className={styles.meta}>
                {p.facts.map((f) => (
                  <span key={f}>{f}</span>
                ))}
              </p>
              <p className={styles.ways}>
                <Out href={p.url}>{words.repo}</Out>
                {p.links.try ? <Out href={p.links.try}>{words.try}</Out> : null}
                {p.links.read ? <Out href={p.links.read}>{words.about}</Out> : null}
              </p>
            </div>
          </article>
        </div>
      ))}
      {foot ? (
        <p className={`ledger__row ${styles.foot}`}>
          <a className={`ledger__to ${styles.footTo}`} href={foot.href}>
            {foot.label}
            {'\u00A0'}
            <Arrow className="arrow arrow--out" />
          </a>
        </p>
      ) : null}
      {/* without script: every leaf under its own row, one after another (and no row marked as the open one: they
          all are) */}
      <noscript>
        <style>{`.${styles.leaf}[hidden]{display:grid!important;visibility:visible!important;grid-column:1/-1!important;grid-row:auto!important}.${styles.album}{display:block!important}.${styles.item}{display:block!important}.${styles.again}{display:none}.${styles.row}::before{opacity:0!important}`}</style>
      </noscript>
    </div>
  );
}

/** A way out to another site: its words on the site's underline, and the mark that leaves after them. */
function Out({ href, children }: { href: string; children: string }) {
  return (
    <a className={`go ${styles.way}`} href={href}>
      <span className="go__way">
        <span className="go__words">{children}</span>
        {'\u00A0'}
        <Arrow className="arrow arrow--out" />
      </span>
    </a>
  );
}

/** A drawing's own text, fetched once from this site's address. */
const texts = new Map<string, Promise<string>>();
const textOf = (src: string) => {
  let t = texts.get(src);
  if (!t) {
    t = fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))));
    texts.set(src, t);
    t.catch(() => texts.delete(src));
  }
  return t;
};
let turn = 0;
const saving = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
/** The page's first screen is done (features/chrome/first-screen): from then on a picture moves as soon as it is seen. */
let settled = false;
let first: Promise<void> | null = null;
const firstScreen = () =>
  (first ??= new Promise<void>((done) => {
    afterFirstScreen(() => {
      settled = true;
      done();
    });
  }));
const inWindow = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.height > 0 && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= r.height / 2;
};

/** The picture on a leaf's plate: its still, and over it the drawing in motion or the film, when it plays. */
function Picture({ figure, active, words }: { figure: Figure; active: boolean; words: AlbumWords['control'] }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  /** a drawing in motion: a fresh copy of its own file, so it starts from its first stroke */
  const [moving, setMoving] = useState<string | null>(null);
  /** between asking for the drawing in motion and its arriving, the sheet is bare (never the finished drawing) */
  const [bare, setBare] = useState(false);
  const [film, setFilm] = useState(false);
  const [dip, setDip] = useState(false);
  const [playing, setPlaying] = useState(false);
  const plays = useRef(0);
  const timer = useRef(0);
  const alive = useRef(true);

  const rest = () => {
    clearTimeout(timer.current);
    video.current?.pause();
    setPlaying(false);
    setFilm(false);
    setDip(false);
    setMoving(null);
    setBare(false);
  };

  const play = async () => {
    clearTimeout(timer.current);
    if (figure.kind === 'film') {
      plays.current = 1;
      setDip(false);
      if (video.current) {
        video.current.currentTime = 0;
        void video.current.play().catch(() => setPlaying(false));
      } else setFilm(true); // (it starts by itself as it arrives: autoPlay, muted)
      return;
    }
    if (figure.kind !== 'drawing' || !figure.moving) return;
    setBare(true);
    try {
      const text = await textOf(figure.moving);
      if (alive.current) setMoving(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`${text}<!--${++turn}-->`)}`);
    } catch {
      if (alive.current) setBare(false); // its still stays
    }
  };

  // open and in the window: it moves, once; closed, or gone from the window: it rests
  useEffect(() => {
    alive.current = true;
    void firstScreen();
    const el = box.current;
    if (!active || !el) return;
    let seen = false;
    let here = true;
    let waiting = false;
    const start = () => {
      if (seen && here && !quiet() && !(figure.kind === 'film' && saving())) void play();
    };
    const come = () => {
      if (seen) return;
      seen = true;
      // (in the page's first window it waits for the first screen: the still is what the page arrives with)
      if (settled) start();
      else if (!waiting) {
        waiting = true;
        void firstScreen().then(start);
      }
    };
    if (inWindow(el)) come();
    const watch = new IntersectionObserver(
      (entries) => {
        const now = entries[entries.length - 1]?.isIntersecting ?? false;
        if (now) come();
        else if (seen) {
          seen = false;
          video.current?.pause();
        }
      },
      { threshold: 0.5 },
    );
    watch.observe(el);
    const still = () => {
      if (quiet()) rest();
    };
    document.addEventListener('ink:still', still);
    return () => {
      alive.current = false;
      here = false;
      watch.disconnect();
      document.removeEventListener('ink:still', still);
      rest();
    };
    // (the figure is the leaf's own and never changes; play and rest only set this picture's state)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const ended = () => {
    // a film plays through twice, dipping into the paper between, then rests on its still
    setDip(true);
    const again = plays.current < 2 && active && box.current !== null && inWindow(box.current);
    timer.current = window.setTimeout(() => {
      const v = video.current;
      if (again && v) {
        plays.current += 1;
        v.currentTime = 0;
        void v.play().catch(() => undefined);
        setDip(false);
      } else {
        setFilm(false);
        setDip(false);
        setPlaying(false);
      }
    }, 520);
  };

  const shows = figure.kind === 'film' ? (playing ? 'pause' : 'play') : 'again';
  return (
    <div className={styles.picture} ref={box}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a project's own picture, served as it is */}
      <img
        className={styles.media}
        src={moving ?? figure.still}
        alt={figure.alt}
        width={figure.width}
        height={figure.height}
        loading="lazy"
        decoding="async"
        data-kind={figure.kind}
        data-bare={bare ? '' : undefined}
        onLoad={(e) => {
          // (bare until the drawing in motion itself has arrived: never a flash of the finished drawing first)
          if (e.currentTarget.currentSrc.startsWith('data:')) setBare(false);
        }}
        onError={() => {
          setMoving(null);
          setBare(false);
        }}
      />
      {film ? (
        <video
          ref={video}
          className={styles.media}
          data-kind="film"
          data-dip={dip ? '' : undefined}
          muted
          playsInline
          autoPlay
          preload="auto"
          aria-hidden="true"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={ended}
        >
          {figure.films.map((f) => (
            <source key={f.src} src={f.src} type={f.type} />
          ))}
        </video>
      ) : null}
      {figure.kind === 'picture' ? null : (
        <button
          className={styles.again}
          type="button"
          aria-label={words[shows]}
          data-shows={shows}
          onClick={() => {
            if (figure.kind === 'film' && playing) {
              video.current?.pause();
              return;
            }
            if (figure.kind === 'film' && video.current && !video.current.ended && video.current.currentTime > 0) {
              void video.current.play().catch(() => undefined); // (paused part-way: it goes on)
              return;
            }
            void play();
          }}
        >
          <svg data-i="pause" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5.5 3.5v9M10.5 3.5v9" />
          </svg>
          <svg data-i="play" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5.5 3.4 12.2 8l-6.7 4.6z" />
          </svg>
          <svg data-i="again" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13 8a5 5 0 1 1-1.6-3.7M13.2 2.6v2.9h-2.9" />
          </svg>
        </button>
      )}
    </div>
  );
}
