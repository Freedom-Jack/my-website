import type { Metadata } from 'next';
import { site } from '@content/site';
import { work } from '@content/pages/work';
import { CasePage } from '@/features/work/CasePage';
import { caseSlugs, loadCase } from '@/features/work/cases';
import { plain } from '@/lib/markup';
import { pageMetadata } from '@/lib/seo';

/** One page per case: content/work/<slug>.mdx. Every case is built ahead; an unknown slug is the 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return caseSlugs().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { meta } = await loadCase(slug);
  return {
    ...pageMetadata(
      { title: `${site.searchName} · ${work.archive.label} · ${plain(meta.title)}`, description: work.archive.note },
      meta.href,
    ),
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <CasePage c={await loadCase(slug)} />;
}
