import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { site } from '@content/site';
import { Band } from '@/components/layout/Band';
import { BootScript } from '@/components/layout/BootScript';
import { InkDefs } from '@/components/layout/InkDefs';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SkipLink } from '@/components/layout/SkipLink';
import { Tail } from '@/components/layout/Tail';
import { elementClasses } from '@/features/landscape/elements';
import { Navigation } from '@/features/navigation/Navigation';
import { Switches } from '@/features/qa/Switches';
import './fonts.css';
// The design system, in order (each feature's CSS Module adds its own layout after these).
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/band.css'; // the painting: the band at every page's top, a ribbon under the header as it is read
import '@/styles/shell.css'; // the header's bar, the page's frame and head, the tail
import '@/styles/opening.css'; // the opening the six places share
import '@/styles/prose.css'; // the two voices and the pieces set in them
import '@/styles/leaves.css'; // the body's shared language: leaves, covers, figures, buttons

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.searchName,
  applicationName: site.name,
  authors: [{ name: site.name, url: `${site.url}/` }],
  formatDetection: { telephone: false, address: false, email: false },
  appleWebApp: { title: site.name }, // the home-screen label (else the full title, cut short)
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f8f8f3',
  colorScheme: 'only light', // cool paper by design (base.css too): never auto-darkened
};

/** The painting, page navigation and signature persist across all six places. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-CA" className={elementClasses()} suppressHydrationWarning>
      <head>
        <BootScript />
      </head>
      <body>
        <SkipLink />
        <Band />
        <InkDefs />
        <SiteHeader nav={site.nav} name={site.name} />
        {children}
        <Tail />
        <Navigation />
        {/* the preview's switch panel: QA builds only (never in the production site) */}
        {process.env.NEXT_PUBLIC_INK_QA === '1' ? <Switches /> : null}
      </body>
    </html>
  );
}
