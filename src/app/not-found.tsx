import type { Metadata } from 'next';
import { notFoundPage } from '@content/pages/not-found';
import { PageMain } from '@/components/page/PageMain';
import { LostMark } from '@/features/chrome/current';

export const metadata: Metadata = {
  title: notFoundPage.meta.title,
  description: notFoundPage.meta.description,
};

/**
 * The 404: off the map, a lone peak and a path into mist. Its title and one line on the paper, then the way back and
 * one other way (a lost page's whole purpose is the way out). Nothing else, and no place is marked "you are here"
 * (LostMark).
 */
export default function NotFound() {
  const t = notFoundPage;
  return (
    <PageMain page="not-found">
      <header className="folio opening">
        <h1 id="lost-title">{t.title}</h1>
        <p>{t.line}</p>
      </header>
      <LostMark />
    </PageMain>
  );
}
