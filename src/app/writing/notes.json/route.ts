import { journal } from '@content/journal';
import { entries } from '@/features/writing/journal';
import { noteIndex } from '@/features/writing/notes';

export const dynamic = 'force-static';

export async function GET() {
  return Response.json({ notes: await noteIndex(), journal: entries(journal) });
}
