import { notFound, permanentRedirect } from 'next/navigation';

/** Old numbered lists have a single continuous destination now. */
export default async function Page({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  if (!/^[1-9][0-9]*$/.test(n)) notFound();
  permanentRedirect('/writing/');
}
