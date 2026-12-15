import manifest from '../../../public/scenes/band/manifest.json';

/**
 * The band's files (public/scenes/band: every page's stills and the whole scroll's strip) are one cut of the one
 * painting, made in one run of tools/build-band.ts. They keep their names when they are cut again, and a browser
 * keeps them for a day (next.config.ts), so an address by name alone could show yesterday's strip in the tail under
 * today's painting at the page's top. Every address therefore carries the cut it belongs to: the manifest's hash of
 * what the files were cut from. One cut, one tag: the top and the tail cannot drift apart, and a new cut is fetched
 * at once.
 */
const CUT = String((manifest as unknown as { inputs?: string }).inputs ?? '').slice(0, 10);

/** The address of a band file by its name in the manifest. */
export const bandFile = (file: string): string => `/scenes/band/${file}${CUT ? `?v=${CUT}` : ''}`;

/** The tall crop needs room above the mountain for the inscription. Match tokens.css and band.css. */
export const phoneFrame = '(max-width: 32.5rem) and (max-aspect-ratio: 8/13)';
