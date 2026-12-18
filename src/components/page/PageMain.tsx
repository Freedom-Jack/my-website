import type { ReactNode } from 'react';
import { PLACES, SCROLL_MAP, type PageId } from '@/features/landscape/places';
import { site } from '@content/site';
import { JsonLd, personLd, professionalLd } from '@/lib/jsonld';

/**
 * A page's <main>: it declares the page's place in the painting (data-stretch, data-distance, data-presence,
 * data-horizon, data-ground, data-inside; the landscape and the navigation read them), holds the engine's anchor
 * (the opening's camera frame, out of the flow in styles/shell.css). A page stands
 * alone: it ends on its own last word, and the way to every other page is the header's. The print-only name line
 * opens it (every page but the Résumé, which has its own letterhead). The page's own structured data (`ld`) goes
 * first.
 */
export function PageMain({
  page,
  children,
  className,
  ld = [],
  printName = true,
}: {
  page: PageId;
  children: ReactNode;
  /** the page's CSS Module root class (its layout rules are scoped under it) */
  className?: string;
  /** additional JSON-LD blocks specific to the page */
  ld?: unknown[];
  printName?: boolean;
}) {
  const place = PLACES[page];
  return (
    <>
      <main
        id="main"
        tabIndex={-1}
        className={className}
        data-page={place.page}
        data-stretch={place.stretch}
        data-distance={place.distance}
        data-presence={place.presence}
        data-horizon={place.horizon}
        data-ground={place.ground || undefined}
        data-inside={place.inside === true ? '' : typeof place.inside === 'number' ? place.inside : undefined}
      >
        {ld.map((data, i) => (
          <JsonLd key={i} data={data} />
        ))}
        <div className="band-anchor" data-landscape="strip" aria-hidden="true" />
        {/* Where a hand can take the painting and pull the scroll (features/navigation/pull.ts): the six places. */}
        {SCROLL_MAP.some((p) => p.still === page) ? <div className="band-grip" aria-hidden="true" /> : null}
        {printName ? (
          <p className="print-name">
            {site.name} · {new URL(site.url).host}
          </p>
        ) : null}
        {children}
      </main>
      <JsonLd data={page === 'resume' ? professionalLd() : personLd()} />
    </>
  );
}
