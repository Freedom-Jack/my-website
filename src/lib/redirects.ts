import { resumePage } from '../../content/pages/resume.ts';

/**
 * The old site's URLs and where they go now. Served as 301s by next.config.ts.
 *
 * The old résumé PDF (it carried a phone number) goes to the résumé page, never to the new /resume.pdf:
 * an old link should land on the page, not silently on a different file. And /resume.pdf itself, the site's own
 * print of the résumé until 2026-12-02, now forwards to his career-kit PDF (content/pages/resume.ts `pdfHref`), for
 * now (a 307: his call, while he updates that résumé).
 */
interface Redirect {
  from: string;
  to: string;
  /** a 307 instead of a 301: for now, not for good */
  forNow?: boolean;
}

export const redirects: readonly Redirect[] = [
  { from: '/projects', to: '/work/' },
  { from: '/blog', to: '/writing/' },
  { from: '/blog/Building-Autonomous-AI-Agents', to: '/writing/what-is-an-ai-agent/' },
  { from: '/writing/building-modular-ai-agents', to: '/writing/what-is-an-ai-agent/' },
  { from: '/blog/welcome-to-my-first-blog', to: '/writing/' },
  { from: '/blog/welcome-to-my-second-blog', to: '/writing/' },
  { from: '/documents/QijinXu_Resume.pdf', to: '/resume/' },
  { from: '/resume.pdf', to: resumePage.pdfHref, forNow: true },
];
