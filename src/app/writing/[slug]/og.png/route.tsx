import { wideCard } from '@/features/writing/card/card';
import { loadNote, noteSlugs } from '@/features/writing/notes';

/** /writing/<slug>/og.png: the note's link preview (1200 × 630). Built ahead, one per note. */
export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await noteSlugs()).map((slug) => ({ slug }));
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return wideCard((await loadNote(slug)).meta);
}
