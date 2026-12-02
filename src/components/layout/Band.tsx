import { Landscape } from '@/features/landscape/Landscape';
import { BandStill } from './BandStill';

/**
 * THE BAND (styles/band.css, features/landscape/band.ts): the painting. A band across the top of every page, which
 * sinks into the paper as the page is read and lies behind it as its background (the veil is the paper that comes up
 * over it). It holds the page's still (every device, from the first paint), and over it the live stage where the
 * engine runs (1200 px and up). The stage is painted wider than the window, so where the band stands in the page's
 * flow its frame cuts it to the window's width. Persistent across pages; decorative.
 */
export function Band() {
  return (
    <>
      <div className="band-frame" aria-hidden="true">
        <div className="band">
          <div className="band__clip">
            <BandStill />
            <Landscape />
          </div>
          <div className="band__mist" />
        </div>
      </div>
      <div className="band-veil" aria-hidden="true" />
    </>
  );
}
