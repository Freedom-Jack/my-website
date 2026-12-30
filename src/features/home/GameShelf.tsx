'use client';

import Link from 'next/link';
import { type FocusEvent, type MouseEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { Arrow } from '@/components/ui/Arrow';
import { afterFirstScreen } from '@/features/chrome/first-screen';
import styles from './home.module.css';

export type Game = { name: string; slug: string; art?: { a: string; a2: string; focus: string } };

/** A game's picture as the plate shows it: eight of the page's twelve columns; a phone's whole width. */
const SIZES = '(min-width: 62rem) min(62vw, 56rem), calc(100vw - 2.5rem)';

/**
 * Home's games, on their dark sheet: the index (the ones he plays with others, each the way to Contact; the ones he
 * has played lately, named only) and one plate, which shows the picture of the game that is taken: the one under
 * the pointer or holding the focus, and it stays until another is taken. With a finger, the first touch of a game
 * shows its picture and the second goes where it leads.
 *
 * No picture is asked for with the page: the one the plate rests on waits for the first screen to be done
 * (first-screen.ts) and for the plate to near the window; every other is asked for when its game is first taken,
 * and is shown once it has come.
 */
export function GameShelf({
  together,
  lately,
  words,
  rest,
}: {
  together: Game[];
  lately: Game[];
  words: { go: string; lately: string };
  rest: string;
}) {
  const all = [...together, ...lately];
  const [picked, setPicked] = useState(rest); // the game that is taken
  const [asked, setAsked] = useState<string[]>([]); // the pictures asked for, the resting one first
  const [come, setCome] = useState<string[]>([]); // the ones that have come
  const [show, setShow] = useState<[string, string | null]>([rest, null]); // the picture shown, and the one under it
  const before = useRef(rest);
  const finger = useRef(false);
  const plate = useRef<HTMLDivElement>(null);

  // the resting picture: after the first screen, as the plate nears the window
  useEffect(() => {
    let io: IntersectionObserver | null = null;
    const off = afterFirstScreen(() => {
      const el = plate.current;
      if (!el) return;
      io = new IntersectionObserver(
        ([e]) => {
          if (!e?.isIntersecting) return;
          io?.disconnect();
          setAsked((a) => (a.includes(rest) ? a : [rest, ...a]));
        },
        { rootMargin: '100% 0px' },
      );
      io.observe(el);
    });
    return () => {
      off();
      io?.disconnect();
    };
  }, [rest]);

  const take = (slug: string) => {
    if (!all.some((g) => g.slug === slug && g.art)) return;
    setPicked(slug);
    setAsked((a) => (a.includes(slug) ? a : [...a, slug]));
    if (come.includes(slug)) setShow(([on, under]) => (on === slug ? [on, under] : [slug, on]));
  };
  const arrived = (slug: string) => {
    setCome((c) => (c.includes(slug) ? c : [...c, slug]));
    if (slug === picked) setShow(([on, under]) => (on === slug ? [on, under] : [slug, on]));
  };

  const slugOf = (t: EventTarget) =>
    t instanceof Element ? t.closest<HTMLElement>('[data-pick]')?.dataset.pick : undefined;
  const over = (e: PointerEvent) => {
    const s = e.pointerType === 'mouse' ? slugOf(e.target) : undefined;
    if (s) take(s);
  };
  const down = (e: PointerEvent) => {
    finger.current = e.pointerType !== 'mouse';
    before.current = picked;
  };
  const focus = (e: FocusEvent) => {
    const s = slugOf(e.target);
    if (s) take(s);
  };
  const click = (e: MouseEvent) => {
    const s = slugOf(e.target);
    if (!s) return;
    // (a finger's first touch of a game shows its picture; its next one goes)
    if (finger.current && s !== before.current) e.preventDefault();
    take(s);
  };

  const row = (g: Game, to: boolean) => (
    <li
      className={styles.item}
      key={g.slug}
      data-pick={g.art ? g.slug : undefined}
      data-on={picked === g.slug ? '' : undefined}
    >
      {to ? (
        <Link className={styles.itemTo} href={`/contact/?game=${g.slug}`} prefetch={false}>
          <span className={styles.itemName}>{g.name}</span>
          <Arrow className={`arrow ${styles.itemGo}`} />
        </Link>
      ) : (
        <span className={styles.itemName}>{g.name}</span>
      )}
    </li>
  );

  return (
    <div className={styles.shelf} onPointerOver={over} onPointerDown={down} onFocus={focus} onClickCapture={click}>
      <div className={styles.index}>
        <h3 className={styles.group} id="together-title">
          {words.go}
        </h3>
        <ul role="list" aria-labelledby="together-title">
          {together.map((g) => row(g, true))}
        </ul>
        <h3 className={styles.group} id="lately-title">
          {words.lately}
        </h3>
        <ul role="list" aria-labelledby="lately-title">
          {lately.map((g) => row(g, false))}
        </ul>
      </div>

      {/* the plate: the taken game's own art, in its own colour, held by a hairline */}
      <div className={styles.plate} ref={plate} aria-hidden="true">
        {all
          .filter((g) => g.art && asked.includes(g.slug))
          .map((g) => (
            // eslint-disable-next-line @next/next/no-img-element -- cut at its sizes by tools/build-games.ts
            <img
              key={g.slug}
              className={styles.art}
              data-art={g.slug}
              data-state={show[0] === g.slug ? 'on' : show[1] === g.slug ? 'under' : undefined}
              src={g.art!.a}
              srcSet={`${g.art!.a} 680w, ${g.art!.a2} 1360w`}
              sizes={SIZES}
              width={680}
              height={383}
              alt=""
              decoding="async"
              onLoad={() => arrived(g.slug)}
              style={{ objectPosition: g.art!.focus }}
            />
          ))}
      </div>
    </div>
  );
}
