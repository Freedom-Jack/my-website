/**
 * The seal: a carved cinnabar stone with his surname cut into it, like a painter's seal. The glyph is the one
 * Chinese character on the site (AGENTS.md, hard rules). Decorative: always aria-hidden. It signs every page once, at
 * the tail (components/layout/Tail), and is pressed when something is done (an answer in Ask, "Copy email"). The
 * glyph and the stone are outlines (./seal-shape, plain data the tools and the cards draw from too).
 *
 * The drawing stands once in the page (components/layout/InkDefs: the stone, the glyph cut out of it by a mask, the
 * ink's filter), and every seal is a reference to it: a page carries two or three seals, and the glyph's outline
 * written out in each (and again in the page's data) was a kilobyte of every page's first packet.
 */
import { SEAL_STONE } from './seal-shape';

export { SEAL_STONE };

/** The id of the one drawing every seal refers to (InkDefs). */
export const SEAL_MARK = 'seal-mark';

/** @param id  no longer needed (each seal once carried its own carving mask); still taken, so a caller need not change */
export function Seal({ className }: { id?: string; className?: string }) {
  return (
    <span className={className ? `seal ${className}` : 'seal'} aria-hidden="true">
      <svg className="seal__mark" viewBox="0 0 64 64" focusable="false">
        <use href={`#${SEAL_MARK}`} />
      </svg>
    </span>
  );
}
