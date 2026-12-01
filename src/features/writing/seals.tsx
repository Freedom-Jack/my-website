import { SEAL_STONE } from '@/components/ui/seal-shape';
import { hashCut } from './seal-cut';

/**
 * A commit's seal on the page (./seal-cut: the carving): the stone of his own seal with the commit's hash cut into
 * it. Decorative: the hash is said in words beside it. The stone takes the shared filter (components/layout/InkDefs:
 * #seal-stone), like every seal on the page.
 */
/** @param id  unique on the page: the carving mask's id */
export function CommitSeal({ sha, id, className }: { sha: string; id: string; className?: string }) {
  return (
    <span className={`seal ${className ?? ''}`} aria-hidden="true">
      <svg className="seal__mark" viewBox="0 0 64 64" focusable="false">
        <defs>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
            <rect width="64" height="64" fill="#fff" />
            <path
              d={hashCut(sha)}
              fill="none"
              stroke="#000"
              strokeWidth={2.35}
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </mask>
        </defs>
        <g filter="url(#seal-stone)">
          <path className="seal__stone" mask={`url(#${id})`} d={SEAL_STONE} />
        </g>
      </svg>
    </span>
  );
}
