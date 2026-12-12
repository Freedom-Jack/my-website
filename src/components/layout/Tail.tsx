import { site } from '@content/site';
import { Seal } from '@/components/ui/Seal';
import { SCROLL_MAP } from '@/features/landscape/places';
import { build } from '@/lib/build';
import { monthYear } from '@/lib/dates';
import { ScrollMap } from './ScrollMap';
import { StillToggle } from './StillToggle';

/** The scroll's places, each named as the header names its page (content/site.ts `nav`), so the two never disagree. */
const NAMED = SCROLL_MAP.map((p) => ({ ...p, label: site.nav.find((n) => n.href === p.href)?.label ?? p.label }));

/**
 * The tail (the footer, on every page). The whole scroll in miniature, laid out as a handscroll: where this page
 * lies along it, and every other place (ScrollMap). Under it the colophon, where a handscroll carries one: at the
 * left its words, on one line where the row has the room, and the build stamp under them (lib/build: the short commit
 * and the build day; a measured number only once `check:budgets -- --write` has written content/measured.json); at
 * the right "Still the landscape", the email and the seal that signs the page. After an in-site page change the
 * route announcer reads the new page's title (features/navigation).
 */
export function Tail() {
  const lcp = build.lcpMs === null ? null : `${(build.lcpMs / 1000).toFixed(1)} s`;
  // (the stamp's parts are held whole; where the row is too narrow for them they stand one under another, and the
  // dot between two is dropped: styles/shell.css)
  const dot = <span className="tail__dot">· </span>;
  return (
    <footer className="tail">
      <ScrollMap label={site.tail.names} places={NAMED} />
      <div className="row tail__base">
        <div className="tail__words">
          <p>{site.tail.colophon}</p>
          <p className="rec tail__stamp">
            <span className="nowrap">
              {site.tail.build} <time dateTime={build.date}>{build.date}</time> · {build.sha}
            </span>
            {lcp ? (
              <>
                {' '}
                <span className="nowrap">
                  {dot}
                  {site.tail.lcp} {lcp}
                </span>
                {build.transferKB !== null ? (
                  <>
                    {' '}
                    <span className="nowrap">
                      {dot}
                      {build.transferKB} KB
                    </span>
                  </>
                ) : null}
                , {build.profile}
                {build.measuredOn ? (
                  <>
                    {' '}
                    (<time dateTime={build.measuredOn}>{build.measuredOn}</time>)
                  </>
                ) : null}
              </>
            ) : null}{' '}
            <span className="nowrap">
              {dot}
              {site.tail.lastChanged} <time dateTime={site.updated}>{monthYear(site.updated)}</time>
            </span>
          </p>
        </div>
        <div className="tail__side">
          <p className="tail__still">
            <StillToggle hint={site.stillHint} />
          </p>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <Seal id="seal-carve-tail" />
        </div>
      </div>
    </footer>
  );
}
