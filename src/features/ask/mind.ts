/**
 * Loaded on the first question in Work. Try filed questions, then word matching.
 * Only an explicit second request starts the model. All matching stays local.
 */
import type { Answer, Brain, Step } from './brain';
import { fileQuestions, filedKey, type Filing } from './filed';
import { isPrivate } from './guard';
import { linesOf, type AskChunk, type Line } from './lines';
import { makeSearch, type Place } from './search';
import { shape, type Said } from './shape';

export type { Place, Said };

export interface Words {
  hash: string;
  chunks: AskChunk[];
  lines: Line[];
  /** the fetch, as it came over the wire (bytes) */
  bytes: number;
}

let filed: Map<string, Filing[]> | null = null;
let searcher: ReturnType<typeof makeSearch> | null = null;

export async function readWords(res: Response): Promise<Words> {
  if (!res.ok) throw new Error(`${res.url}: ${res.status}`);
  const text = await res.text();
  const { chunks, meta } = JSON.parse(text) as { meta: { corpusHash: string }; chunks: AskChunk[] };
  // Its size as the browser measured it on the wire, including a cached response.
  let bytes = 0;
  try {
    const entries = performance.getEntriesByName(res.url, 'resource') as PerformanceResourceTiming[];
    bytes = entries.at(-1)?.encodedBodySize ?? 0;
  } catch {
    bytes = 0;
  }
  return { hash: meta.corpusHash, chunks, lines: linesOf(chunks), bytes: bytes || text.length };
}

export type First =
  | { kind: 'filed'; answers: Said[] }
  | { kind: 'private' }
  | { kind: 'places'; places: Place[]; passages: number; ms: number };

/** Steps 0 and 1: no model, nothing fetched beyond the words. */
export function first(q: string, w: Words): First {
  filed ??= fileQuestions(w.lines);
  const f = filed.get(filedKey(q));
  if (f) return { kind: 'filed', answers: f.map(({ l, at }) => shape(w.lines, l, at)) };
  // what the site keeps off its pages is not searched for
  if (isPrivate(q)) return { kind: 'private' };
  searcher ??= makeSearch(w.chunks, w.lines);
  const t0 = performance.now();
  const places = searcher.query(q);
  return { kind: 'places', places, passages: searcher.passages, ms: performance.now() - t0 };
}

let brain: Brain | null = null;
let listener: ((s: Step) => void) | null = null;
let model = 0;

/** The model's size once it is in the browser (bytes); 0 until then. */
export const modelHere = () => model;

/** Step 2: the model's reading. The worker and the model's files come with the first call, never before. */
export async function closer(q: string, w: Words, onStep: (s: Step) => void): Promise<Answer> {
  listener = onStep;
  try {
    const { createBrain } = await import('./brain');
    brain ??= createBrain(
      (s) => {
        if (s.kind === 'load' && s.done) model = s.total;
        listener?.(s);
      },
      () => Promise.resolve(w.chunks),
      w.hash,
    );
    return await brain.ask(q, onStep);
  } catch {
    return { kind: 'error' };
  }
}
