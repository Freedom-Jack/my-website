import type { Metadata } from 'next';
import { writing } from '@content/pages/writing';
import { noteSlugs } from '@/features/writing/notes';
import { PAGE_SIZE } from '@/features/writing/properties';
import { WritingIndex } from '@/features/writing/WritingIndex';
import { pageMetadata } from '@/lib/seo';

/**
 * Writing's numbered pages (/writing/page/2/ on): the list a page at a time, for a reader without a script (with
 * one, "Show more" adds to the list in place, and these are never needed). The first page is Writing itself.
 */
export const dynamicParams = false;

export async function generateStaticParams() {
  const pages = Math.ceil((await noteSlugs()).length / PAGE_SIZE);
  return Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({ n: String(i + 2) }));
}

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n } = await params;
  return pageMetadata(
    { title: `${writing.meta.title} · ${writing.list.page.replace('{n}', n)}`, description: writing.meta.description },
    `/writing/page/${n}/`,
  );
}

export default async function Page({ params }: Props) {
  const { n } = await params;
  return <WritingIndex page={Number(n)} />;
}
