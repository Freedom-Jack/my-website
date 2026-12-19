import type { ReactNode } from 'react';

/**
 * THE OPENING: the first thing on each of the six places' pages, one object on all six (styles/opening.css). It
 * stands where the painting goes into the paper, the scroll's own lower margin, where each place is named.
 *
 *   name    the place's name, the page's <h1>: the header's word for it (Home's is his name). It is the one part
 *           that belongs to the scroll: under the hand it leaves with its place and the next place's comes in
 *           with the painting, on the same line (features/navigation/titles.ts)
 *   line    the words the page opens with, at most two short parts, each on a line of its own
 *   ways    the page's first handles, at the row's far end
 *
 * A part a page does not have is simply absent; the grid holds, and the page's first component begins on one line
 * under it on every page.
 */
export function Opening({
  id,
  name,
  line = [],
  ways,
  className,
}: {
  /** the <h1>'s id, where something on the page refers to it */
  id?: string;
  name: string;
  line?: ReactNode[];
  ways?: ReactNode;
  className?: string;
}) {
  const parts = line.filter((part) => part !== null && part !== undefined && part !== false && part !== '');
  return (
    <header className={className ? `open ${className}` : 'open'}>
      <h1 className="open__name" id={id}>
        {name}
      </h1>
      {parts.length > 0 && (
        <div className="open__line">
          {parts.map((part, i) => (
            <p className="open__part" key={i}>
              {part}
            </p>
          ))}
        </div>
      )}
      {ways ? <div className="open__ways">{ways}</div> : null}
    </header>
  );
}
