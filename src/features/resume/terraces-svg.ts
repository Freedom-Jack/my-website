import { createHash } from 'node:crypto';
import { H, type Drawing, type Mark } from './terraces-drawing.ts';

/** The same vector at every size. The labels and dots stay in the page, outside the drawing. */
export function terraceImage({ width, top, ground, mist, marks }: Drawing) {
  const wash = `terraces-wash-${width}`;
  const color = /^#[0-9a-f]{6}$/i;
  const path = ({ d, fill, stroke, width: weight, opacity }: Mark) => {
    // Admit only the drawing's path alphabet, solid inks and its own local gradient.
    if (
      !/^[MLCZ0-9 .-]+$/.test(d) ||
      (fill && fill !== `url(#${wash})` && !color.test(fill)) ||
      (stroke && !color.test(stroke))
    ) {
      throw new Error('Invalid terrace mark');
    }
    const ink = stroke ? ` stroke="${stroke}"` : '';
    const line = weight === undefined ? '' : ` stroke-width="${weight}"`;
    const alpha = opacity === undefined ? '' : ` opacity="${opacity}"`;
    return `<path d="${d}" fill="${fill ?? 'none'}"${ink}${line}${alpha}/>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${H}" preserveAspectRatio="none">
<defs>
<linearGradient id="${wash}" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${ground}">
<stop offset="0" stop-color="#2e79b0" stop-opacity="0.2"/>
<stop offset="0.55" stop-color="#2e79b0" stop-opacity="0.09"/>
<stop offset="1" stop-color="#2e79b0" stop-opacity="0.03"/>
</linearGradient>
<linearGradient id="mist" x1="0" y1="0" x2="1" y2="0">
<stop offset="${(mist - 1) / 100}" stop-color="#fff"/>
<stop offset="1" stop-color="#fff" stop-opacity="0"/>
</linearGradient>
<mask id="mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${H}">
<rect width="${width}" height="${H}" fill="url(#mist)"/>
</mask>
</defs>
<g stroke-linecap="round" stroke-linejoin="round" mask="url(#mask)">${marks.map(path).join('')}</g>
</svg>`;
  return { svg, version: createHash('sha256').update(svg).digest('hex').slice(0, 16) };
}
