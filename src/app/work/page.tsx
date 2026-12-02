import type { Metadata } from 'next';
import { work } from '@content/pages/work';
import { WorkIndex } from '@/features/work/WorkIndex';
import { pageMetadata } from '@/lib/seo';

/** The open projects are read on the server (features/projects/source): at build time, then at most once an hour. */
export const revalidate = 3600;

export const metadata: Metadata = pageMetadata(work.meta, '/work/');

export default function Page() {
  return <WorkIndex />;
}
