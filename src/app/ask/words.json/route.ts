import { publicChunk } from '@/features/craft/build';
import { buildCorpus } from '@/features/craft/corpus';

export const dynamic = 'force-static';

/** The browser downloads the same text for everyone. No question is sent with this request. */
export function GET() {
  const corpus = buildCorpus('work');
  return Response.json({ meta: { corpusHash: corpus.hash }, chunks: corpus.chunks.map(publicChunk) });
}
