'use client';

import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { coverActions as words } from '@content/actions';
import { retryArtwork } from '@content/pages/shelf';
import { revealArtwork } from '@/components/ui/reveal-artwork';
import { spareTransfers } from '@/features/landscape/probe';
import { afterFirstScreen } from '@/features/chrome/first-screen';
import { ArtworkDetail, type Browsing } from './ArtworkDetail';
import styles from './home.module.css';

type Game = { slug: string; name: string; credit: string; strip?: string; cover?: string; large?: string };
type Choice = { node: HTMLDetailsElement; slug: string; strip: boolean; native: boolean; restored: boolean };

const wide = (game: Game) => game.slug === 'phantom-blade-zero';
function columns(panels: Game[], lit: Game | undefined) {
  return panels
    .map((game) => {
      if (wide(game)) return game === lit ? 'var(--wide-open)' : '1.4fr';
      return game === lit ? 'var(--panel-open)' : '1fr';
    })
    .join(' ');
}

// The image can finish before hydration. Keep the printed title for a failed request.
function markStrip(image: HTMLImageElement | null) {
  if (image) image.toggleAttribute('data-painted', image.complete && image.naturalWidth > 0);
}

function selection(node: HTMLDetailsElement, native: boolean): Choice {
  const { panel, pick } = node.querySelector('summary')!.dataset;
  // Back can reopen the disclosure before the shelf ref attaches. Keep its
  // enhanced controls while leaving scroll and focus to navigation.
  const restored = node.hasAttribute('data-restore');
  return { node, slug: panel ?? pick!, strip: !!panel, native: native && !restored, restored };
}

function Imprint({ game, group }: { game: Game; group: string }) {
  const [publisher, ...source] = game.credit.split(' · ');
  return (
    <span className={styles.credit}>
      <span className={styles.byline}>
        {publisher}
        <span>{group}</span>
      </span>
      {source.join(' · ')}
    </span>
  );
}

// Mount only for a new selection after hydration. Each request owns its own feedback.
function Artwork({ game, browse }: { game: Game; browse?: Browsing }) {
  const [picture, setPicture] = useState<'loading' | 'ready' | 'failed'>('loading');
  if (picture === 'failed') {
    return (
      <div className={styles.missing}>
        <span role="status">{words.missing}</span>
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.closest('details')?.querySelector('summary')?.focus({ preventScroll: true });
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
        sizes="(min-width: 40.01rem) and (max-width: 74.99rem) and (max-aspect-ratio: 9/10) 49vw, (max-width: 42rem) min(89vw, 440px), (max-width: 68rem) 41vw, min(32vw, 454px)"
        width="680"
        height="383"
        alt={words.alt.replace('{name}', game.name)}
        data-art={game.slug}
        onLoad={() => setPicture('ready')}
        onError={() => setPicture('failed')}
      />
      {picture === 'ready' && game.cover && (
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

export function GameShelf({
  note,
  games,
  split,
  groups,
  title,
  date,
}: {
  note: string;
  title: string;
  date: ReactNode;
  games: Game[];
  split: number;
  groups: string[];
}) {
  const group = useId();
  const panels = games.filter((game) => game.strip && game.cover);
  const [stop, setStop] = useState<string>();
  const [choice, choose] = useState<Choice | null>(null);
  const [preview, setPreview] = useState<Game | null>(null);
  const shelf = useRef<HTMLDivElement | null>(null);
  const names = useRef<HTMLDetailsElement | null>(null);
  const positions = useRef<{ list?: number; art?: number; shown?: number }>({});
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const sliding = useRef(false);
  const active = stop !== undefined;
  const lit = games.find((game) => game.slug === choice?.slug) ?? preview ?? undefined;

  // Give the landscape first use of the connection. Scroll and keyboard
  // focus can still reveal the strips earlier, even before hydration.
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('games-wait')) return;
    return afterFirstScreen(() => {
      if (!spareTransfers() && document.visibilityState === 'visible') root.classList.remove('games-wait');
    });
  }, []);

  // Listen only while a return position exists. A reader can scroll away and back to the same pixel.
  const moved = useCallback(function moved() {
    if (positions.current.shown === scrollY) return;
    positions.current = {};
    window.removeEventListener('scroll', moved);
  }, []);

  const remember = useCallback(() => {
    const saved = positions.current;
    saved.shown = scrollY;
    if (saved.art !== undefined || saved.list !== undefined) window.addEventListener('scroll', moved);
  }, [moved]);

  // The browser owns open, including taps while React is loading. Keep that exact
  // summary, focus and background until closed. Never replay a click or scroll on mount.
  const attach = useCallback(
    (root: HTMLDivElement | null) => {
      shelf.current = root;
      positions.current = {};
      window.removeEventListener('scroll', moved);
      if (!root) return;
      const opened = root.querySelector<HTMLDetailsElement>('details[name][open]');
      const current = opened && selection(opened, true);
      const first =
        root.querySelector<HTMLElement>('[data-panel]:focus') ?? root.querySelector<HTMLElement>('[data-panel]');
      setStop(current?.strip ? current.slug : (first?.dataset.panel ?? ''));
      choose((previous) => (previous?.node === opened ? previous : current));
    },
    [moved],
  );

  // Read before the native toggle can shorten the page and clamp scrollY.
  // A switch between covers shares the first origin. Any other scroll takes priority.
  function beforeToggle(node: HTMLDetailsElement) {
    window.removeEventListener('scroll', moved);
    const y = scrollY;
    if (positions.current.shown !== y) positions.current = {};
    const level = node === names.current ? 'list' : 'art';
    if (!node.open) positions.current[level] ??= y;
    else {
      // Return in the closing frame, before the browser paints the shorter page.
      const top = positions.current[level];
      if (top !== undefined && top !== y) scrollTo({ top, behavior: 'instant' });
    }
  }

  function returnTo(level: 'list' | 'art') {
    const saved = positions.current;
    const top = saved[level];
    if (level === 'list') positions.current = {};
    else delete saved.art;
    if (top === undefined) return;
    // An open panel can hide a much longer list. Its origin is reachable again now.
    if (scrollY !== top) scrollTo({ top, behavior: 'instant' });
    remember();
  }

  function changed(node: HTMLDetailsElement, reopened: boolean) {
    if (node.open) {
      const next = selection(node, false);
      if (next.restored) {
        node.removeAttribute('data-restore');
        if (next.strip) setStop(next.slug);
      }
      // Closed and opened again before the browser reported either (Escape, then Enter, on a busy page): the two
      // arrive as one event from open to open. That is a new selection, even of the cover the browser opened first.
      choose((previous) => (previous?.node === node && !reopened ? previous : next));
      return;
    }
    // An exclusive group also sends a close event for the previous disclosure.
    choose((previous) => (previous?.node === node ? null : previous));
    if (shelf.current?.querySelector('details[name][open]') || node.closest('#game-titles:not([open])')) return;
    node.querySelector('summary')?.focus({ preventScroll: true });
    returnTo('art');
  }

  useLayoutEffect(() => {
    if (!choice || choice.native || choice.restored || !choice.node.open) return;
    const item = choice.node;
    item.querySelector('summary')?.focus({ preventScroll: true });
    revealArtwork(choice.strip ? item.parentElement! : item);
    remember();
  }, [choice, remember]);

  // Touch and arrow-key browsing share the disclosure, focus and return position.
  function openPanel(target: HTMLElement) {
    const panel = target.closest('details')!;
    beforeToggle(panel);
    panel.open = true;
    target.focus({ preventScroll: true });
  }
  function browsing(lane: number): Browsing {
    const index = (direction: 1 | -1) => (lane - 1 + direction + panels.length) % panels.length;
    return {
      neighbour: (direction) => panels[index(direction)]!,
      choose: (direction) => {
        const next = shelf.current?.querySelectorAll<HTMLElement>('[data-panel]')[index(direction)];
        if (next) openPanel(next);
      },
    };
  }

  function entry(game: Game, lane?: number) {
    const strip = lane !== undefined;
    const selected = choice?.slug === game.slug && choice.strip === strip;
    // Disabled scripting makes even hidden lazy images eager. Give the open
    // disclosure alone a CSS image, then retire the CSS URLs as React takes over.
    const fallback = !active || (selected && choice?.native);
    const picture =
      selected && !fallback ? (
        <Artwork game={game} browse={lane && panels.length > 1 ? browsing(lane) : undefined} />
      ) : (
        <div
          className={styles.window}
          role="img"
          aria-label={words.alt.replace('{name}', game.name)}
          data-art={selected ? game.slug : undefined}
          style={
            fallback
              ? ({ '--art': `url(${game.cover})`, '--large': game.large && `url(${game.large})` } as CSSProperties)
              : undefined
          }
        />
      );
    const close = (
      <span className={styles.close} data-close="">
        {words.close}
      </span>
    );
    return (
      <details
        key={game.slug}
        name={group}
        suppressHydrationWarning
        className={strip ? styles.panel : styles.row}
        style={strip ? ({ '--lane': lane } as CSSProperties) : undefined}
        data-reading-key={`${strip ? 'panel' : 'pick'}-${game.slug}`}
        id={selected ? 'opened-cover' : undefined}
        onToggle={(e) => changed(e.currentTarget, (e.nativeEvent as Partial<ToggleEvent>).oldState === 'open')}
      >
        <summary
          className={strip ? styles.slat : styles.pick}
          onClick={(e) => beforeToggle(e.currentTarget.closest('details')!)}
          data-panel={strip ? game.slug : undefined}
          data-pick={strip ? undefined : game.slug}
          data-accent={(strip ? lit === game : !choice && preview === game) || undefined}
          tabIndex={strip && active ? (game.slug === stop ? 0 : -1) : undefined}
          title={strip && choice?.strip && !selected ? game.name : undefined}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' && !choice) setPreview(game);
          }}
          onFocus={() => {
            if (strip) setStop(game.slug);
            setPreview(game);
          }}
        >
          {strip ? (
            <>
              <span className="visually-hidden">{words.show.replace('{name}', game.name)}</span>
              {/* Only a script lays this title on a fold, while its picture is still on the way. */}
              <span className={styles.spine} aria-hidden="true" data-js-only>
                {game.name}
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-cut narrow folding panels */}
              <img
                src={game.strip}
                ref={markStrip}
                onLoad={(event) => markStrip(event.currentTarget)}
                onError={(event) => markStrip(event.currentTarget)}
                width={wide(game) ? 170 : 136}
                height="765"
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span className={styles.caption}>
                <strong>{game.name}</strong>
                {close}
              </span>
            </>
          ) : (
            <>
              {game.name}
              {close}
            </>
          )}
        </summary>
        {strip ? (
          <>
            {picture}
            <Imprint game={game} group={groups[games.indexOf(game) < split ? 0 : 1]} />
          </>
        ) : (
          <div className={styles.opened}>
            {picture}
            <span className={styles.credit}>{game.credit}</span>
          </div>
        )}
      </details>
    );
  }

  // Moving focus can scroll a title underneath a stationary pointer.
  function showFocusedGame() {
    const focused = shelf.current?.querySelector<HTMLElement>('summary:focus-visible');
    const key = focused?.dataset.panel ?? focused?.dataset.pick;
    setPreview(games.find((game) => game.slug === key) ?? null);
  }

  // The note points to the same native disclosure as the folded cover.
  // Leave the sentence intact until that disclosure is ready to use.
  const featured = panels.find((game) => game.slug === 'wuthering-waves');
  const at = featured ? note.indexOf(featured.name) : -1;
  const coverNote = (
    <p className={styles.choice}>
      {active && featured && at >= 0 ? (
        <>
          {note.slice(0, at)}
          <button
            type="button"
            data-cover-note=""
            aria-label={words.show.replace('{name}', featured.name)}
            onClick={() => {
              const panel = shelf.current?.querySelector<HTMLElement>(`[data-panel="${featured.slug}"]`);
              if (!panel) return;
              if (panel.closest('details')?.open) {
                panel.focus({ preventScroll: true });
                revealArtwork(panel.closest('details')!.parentElement!);
              } else openPanel(panel);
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
  );

  return (
    <>
      {coverNote}
      <div
        className={styles.shelf}
        data-games=""
        data-ready={active || undefined}
        ref={attach}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return;
          const node = e.currentTarget.querySelector<HTMLDetailsElement>('details[name][open]') ?? names.current;
          if (!node?.open) return;
          e.preventDefault();
          beforeToggle(node);
          node.open = false;
          node.querySelector('summary')?.focus({ preventScroll: true });
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') showFocusedGame();
        }}
        onBlur={(e) => {
          if (!shelf.current?.contains(e.relatedTarget)) setPreview(null);
        }}
      >
        <header className="section-rule">
          <h2 className="section-name" id="games-title">
            {title}
          </h2>
          {date}
          <span className={styles.tap} aria-hidden="true">
            {active ? words.browse : words.tap}
          </span>
        </header>
        <div className={styles.dock}>
          <div
            className={styles.folds}
            style={{ gridTemplateColumns: columns(panels, lit), '--lanes': panels.length } as CSSProperties}
            role={active ? 'toolbar' : 'group'}
            aria-label={words.label}
            onPointerDown={(event) => {
              if (!event.isPrimary || choice || !active) {
                finger.current = null;
                return;
              }
              sliding.current = false;
              if (event.pointerType !== 'touch') return;
              finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            }}
            onPointerMove={(event) => {
              const start = finger.current;
              if (!start || start.id !== event.pointerId) return;
              const dx = Math.abs(event.clientX - start.x);
              if (!sliding.current && dx < Math.max(9, Math.abs(event.clientY - start.y) * 1.4)) return;
              sliding.current = true;
              // Touch implicitly captures the starting panel. Find the strip under the finger.
              const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-panel]');
              if (hit && event.currentTarget.contains(hit)) {
                setPreview(panels.find((game) => game.slug === hit.dataset.panel) ?? null);
              }
            }}
            onPointerUp={() => {
              finger.current = null;
            }}
            onPointerCancel={() => {
              finger.current = null;
              if (sliding.current) setPreview(null);
            }}
            onClickCapture={(event) => {
              if (!sliding.current || !event.detail) return;
              event.preventDefault();
              event.stopPropagation();
              sliding.current = false;
            }}
            aria-orientation={active ? 'horizontal' : undefined}
            onKeyDown={(e) => {
              if (!active || e.altKey || e.ctrlKey || e.metaKey) return;
              const stops = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-panel]'));
              const here = stops.indexOf(e.target as HTMLElement);
              if (here < 0) return;
              const next = {
                ArrowLeft: (here + stops.length - 1) % stops.length,
                ArrowRight: (here + 1) % stops.length,
                Home: 0,
                End: stops.length - 1,
              }[e.key];
              if (next === undefined) return;
              e.preventDefault();
              const target = stops[next];
              const current = e.currentTarget.querySelector('details[open]');
              if (current) {
                // A held key should not request every full image.
                if (e.repeat) return;
                openPanel(target);
              } else target.focus();
            }}
          >
            {panels.map((game, index) => entry(game, index + 1))}
          </div>
        </div>
        <details
          className={styles.index}
          ref={names}
          id="game-titles"
          data-reading-key="game-titles"
          suppressHydrationWarning
          onToggle={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.currentTarget.hasAttribute('data-restore')) {
              e.currentTarget.removeAttribute('data-restore');
              return;
            }
            if (e.currentTarget.open) {
              const first = e.currentTarget.querySelector('h3')?.parentElement;
              if (active && first) revealArtwork(e.currentTarget, first);
              remember();
              return;
            }
            const opened = e.currentTarget.querySelector<HTMLDetailsElement>('details[name][open]');
            if (opened) opened.open = false;
            returnTo('list');
          }}
        >
          <summary onClick={() => beforeToggle(names.current!)}>
            <span aria-hidden="true" className={styles.help} data-preview={preview?.name}>
              {preview?.name ?? words.help}
            </span>
            <span aria-hidden="true" className={styles.when}>
              {date}
            </span>
            <span className={styles.count}>
              <span>{words.count.replace('{n}', String(games.length))}</span>
              <span>{words.hide}</span>
            </span>
          </summary>
          <div className={styles.list}>
            {[games.slice(0, split), games.slice(split)].map((items, index) => (
              <div key={groups[index]}>
                <h3>{groups[index]}</h3>
                <ul role="list">
                  {items.map((game) => (
                    <li key={game.slug}>
                      {game.cover ? entry(game) : <span className={styles.pick}>{game.name}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </div>
    </>
  );
}
