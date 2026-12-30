import type { CSSProperties, ReactNode } from 'react';
import { inscriptions, type InscriptionId } from '@content/inscriptions';

/**
 * A page's opening: its own title, in the mist at the painting's foot (styles/shell.css .page-head) and, on Home,
 * what is inscribed in the painting's sky.
 *
 * `place`: the inscription that stands in this page's sky (content/inscriptions.ts: Home's only), as a painting
 * carries one: a few small columns of brush script with the seal, drawn as artwork (public/inscriptions/), and the
 * line in English beside it. It stands in the sky at the page's top and leaves with it as the page is read
 * (styles/band.css .inscription).
 * `children`: the page's title alone (its <h1>, or the Résumé's name for the page). A page's own line belongs to the
 * page, never beside its title: About's heads his account, Projects' opens In the open, the Journal's stands over its
 * list. Only a case's page, kept as it is, still carries a line under its title.
 */
export function Inscription({ place, children }: { place?: InscriptionId; children?: ReactNode }) {
  const v = place ? inscriptions.lines[place] : null;
  return (
    <>
      {v ? (
        <div className="inscription">
          <div className="inscription__at">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG drawing */}
            <img
              className="inscription__art"
              src={v.src}
              width={v.width}
              height={v.height}
              alt={`${inscriptions.alt}: ${v.pinyin}`}
              style={{ '--h': v.height / 32 } as CSSProperties}
              decoding="async"
            />
            <p className="inscription__en">
              {v.en.map((line) => (
                <span key={line}>{line}</span>
              ))}
              <cite>{inscriptions.from}</cite>
            </p>
          </div>
        </div>
      ) : null}
      {children ? <header className="row page-head">{children}</header> : null}
    </>
  );
}
