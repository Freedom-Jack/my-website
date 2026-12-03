import type { ReactNode } from 'react';
import { Arrow } from './Arrow';

/**
 * A way on's words on their rule, and the mark after them (prose.css .go__way). The mark is held to the last word
 * by a space that does not break, so it never stands alone on a line of its own. The inside of <Go>; on its own
 * inside a way on that is not a plain link (`<button className="go">`, an `<a>` drawn by a client component). It
 * imports nothing but the mark, so a client component may take it.
 */
export function Way({ children }: { children: ReactNode }) {
  return (
    <span className="go__way">
      <span className="go__words">{children}</span>
      {'\u00A0'}
      <Arrow />
    </span>
  );
}
