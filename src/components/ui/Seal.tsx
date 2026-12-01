/**
 * The seal: a carved cinnabar stone with his surname cut into it, like a painter's seal. The glyph is the one
 * Chinese character on the site (AGENTS.md, hard rules). Decorative: always aria-hidden. It signs every page once, at
 * the tail (components/layout/Tail), and is pressed when something is done (an answer in Ask, "Copy email"). The
 * glyph and the stone are outlines (./seal-shape, plain data the tools and the cards draw from too).
 */
import { SEAL_GLYPH, SEAL_STONE } from './seal-shape';

export { SEAL_STONE };

/** @param id  unique per page: the carving mask's id ("seal-carve-tail" at the tail) */
export function Seal({ id, className }: { id: string; className?: string }) {
  return (
    <span className={className ? `seal ${className}` : 'seal'} aria-hidden="true">
      <svg className="seal__mark" viewBox="0 0 64 64" focusable="false">
        <defs>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
            <rect width="64" height="64" fill="#fff" />
            <path className="seal__glyph" d={SEAL_GLYPH} />
          </mask>
        </defs>
        <g filter="url(#seal-stone)">
          <path className="seal__stone" mask={`url(#${id})`} d={SEAL_STONE} />
        </g>
      </svg>
    </span>
  );
}
