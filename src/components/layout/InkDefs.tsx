'use client';

import { SEAL_MARK } from '@/components/ui/Seal';
import { SEAL_GLYPH, SEAL_STONE } from '@/components/ui/seal-shape';

/**
 * What every seal on the page shares (components/ui/Seal), drawn once: the seal itself (the stone, with his
 * surname's glyph cut out of it by a mask: each seal is a <use> of it) and the seal's ink filter (the carved stone's
 * chipped edge and the sparse specks where the ink did not take; a commit's seal takes it too:
 * features/writing/seals). Decorative. (Laid out with no size, never display: none: a drawing referred to from a
 * hidden tree is not drawn in every browser.)
 *
 * A client component, though nothing in it ever changes: a server component's markup is sent twice, once as HTML and
 * once in the page's data for React, and this drawing twice over was a kilobyte of every page's first packets. As a
 * client component it is sent once, as HTML, and its outline rides in the script the header's seal already needed.
 */
export function InkDefs() {
  return (
    <svg className="ink-defs" aria-hidden="true" focusable="false">
      <filter id="seal-stone" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves={3} seed={11} result="n" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="n"
          scale={2.4}
          xChannelSelector="R"
          yChannelSelector="G"
          result="d"
        />
        <feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves={2} seed={3} result="g" />
        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -11 7.7" result="speck" />
        <feComposite in="d" in2="speck" operator="in" />
      </filter>
      <symbol id={SEAL_MARK} viewBox="0 0 64 64" overflow="visible">
        <mask id="seal-carve" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" />
          <path className="seal__glyph" d={SEAL_GLYPH} />
        </mask>
        <g filter="url(#seal-stone)">
          <path className="seal__stone" mask="url(#seal-carve)" d={SEAL_STONE} />
        </g>
      </symbol>
    </svg>
  );
}
