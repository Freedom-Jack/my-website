'use client';

import { navigation } from '@content/actions';
import type { site } from '@content/site';
import { Seal } from '@/components/ui/Seal';
import { useCurrent } from '@/features/chrome/current';

/** `name`: Home's title on the scroll is his name; the other places' are the header's own words. */
export function SiteHeader({ nav, name }: Pick<typeof site, 'nav' | 'name'>) {
  const current = useCurrent();
  return (
    <header className="site-header">
      <nav className="site-nav" aria-label={navigation.label}>
        <ul className="site-nav__list" role="list">
          {nav.map(({ href, label }) => (
            <li key={href}>
              {/* A normal link stays usable until Navigation can take the whole trip. */}
              <a
                href={href}
                aria-current={current(href)}
                className={href === '/' ? 'site-header__home' : undefined}
                aria-label={href === '/' ? label : undefined}
                data-place={href === '/' ? name : label}
              >
                {href === '/' && <Seal />}
                <span className="site-nav__word" data-word={label}>
                  {label}
                </span>
              </a>
            </li>
          ))}
        </ul>
        {/* The pointer of the scroll while the painting moves (features/navigation/mark.ts). */}
        <span className="site-nav__mark" aria-hidden="true" />
      </nav>
    </header>
  );
}
