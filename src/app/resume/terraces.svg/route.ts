import { resume } from '@/features/resume/resume';
import { drawTerraces } from '@/features/resume/terraces-drawing';
import { terraceImage } from '@/features/resume/terraces-svg';

export const dynamic = 'force-static';

// Only the local drawing is served. A query string never selects a source or supplies SVG.
export function GET() {
  const { svg, version } = terraceImage(drawTerraces(resume));
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      ETag: `W/"${version}"`,
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
      'Content-Security-Policy':
        "default-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; sandbox",
    },
  });
}
