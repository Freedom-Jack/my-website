import { noteIndex } from '@/features/writing/notes';

/**
 * /writing/notes.json: the build's index of notes, every note as Writing's list knows it, newest first
 * (features/writing/properties `Entry`). Made once, at build time; the list asks for it only when the reader turns
 * to the filter, the order or "Show more" (features/writing/NoteList), by the tag its page was built with.
 */
export const dynamic = 'force-static';

export async function GET() {
  const { notes } = await noteIndex();
  return Response.json({ notes });
}
