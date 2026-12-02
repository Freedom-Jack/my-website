import type { ReactNode } from 'react';
import { InlineLink } from '@/lib/inline';
import { Way } from './Way';

/** A way on: a link whose words stand on a rule that runs on into an arrow's head (prose.css .go, ./Way). */
export function Go({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <InlineLink href={href} className={className ? `go ${className}` : 'go'}>
      <Way>{children}</Way>
    </InlineLink>
  );
}
