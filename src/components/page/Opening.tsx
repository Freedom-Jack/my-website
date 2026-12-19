import type { ReactNode } from 'react';

/**
 * THE OPENING: the first thing on each of the six places' pages, one object on all six (styles/opening.css). It
 * stands where the painting goes into the paper, the scroll's own lower margin, where each place is named.
 *
 *   name    the place's name, the page's <h1>: the header's word for it (Home's is his name). It is the one part
 *           that belongs to the scroll: under the hand it leaves with its place and the next place's comes in
 *           with the painting, on the same line (features/navigation/titles.ts)
 *   ways    a handle the page keeps beside its name (Work's way to its questions), at the far end of the name's
 *           column, in the handles' one form (.handles)
 *
 * Nothing is said beside the name. On its line the page's own first thing begins (the page marks it .open-rise):
 * the name heads the narrow column, the thing stands in the wide one, whole in the first window.
 */
export function Opening({
  id,
  name,
  ways,
  className,
}: {
  /** the <h1>'s id, where something on the page refers to it */
  id?: string;
  name: string;
  ways?: ReactNode;
  className?: string;
}) {
  return (
    <header className={className ? `open ${className}` : 'open'}>
      <h1 className="open__name" id={id}>
        {name}
      </h1>
      {ways ? <div className="open__ways handles">{ways}</div> : null}
    </header>
  );
}
