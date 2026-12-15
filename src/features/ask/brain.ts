/**
 * "Ask the painting", step 2, the closer reading: what happens to a visitor's question when they ask for the model
 * (the page's side; the model itself runs in ask.worker.ts).
 *
 *   1. the model reads the line into a vector;
 *   2. a private matter is turned away before anything is searched (guard.ts: the sheet has already turned it away
 *      before this step is ever offered; kept here so the model's reading can never be asked one);
 *   3. otherwise the line is measured against every line of the site's own words and against the questions each
 *      line is filed under (questions.ts); the three closest are reported with their scores, and under a floor it
 *      says it does not know: it never writes an answer of its own;
 *   4. every step is reported as it happens, with its real numbers (the sheet sets them down).
 */
import { cosine, unpackVector } from './encoder';
import { isPrivate } from './guard';
import { linesOf, sentences, type AskChunk, type Line } from './lines';
import { hrefOf, LONG, shape, where, type Said } from './shape';

/** A step of the trace, as it happens. */
export type Step =
  | { kind: 'load'; loaded: number; total: number; done: boolean }
  | { kind: 'read'; tokens: number }
  | { kind: 'embed'; dim: number; ms: number }
  | { kind: 'guard' }
  | {
      kind: 'search';
      lines: number;
      floor: number;
      /** the three closest lines, the closest first: where each stands and its score */
      top: { source: string; href: string; score: number }[];
    };

export type Answer =
  | ({ kind: 'answer' } & Said)
  | { kind: 'private' }
  | { kind: 'unknown'; score: number; floor: number }
  | { kind: 'error' };

/** public/ask/index.json (tools/build-ask.ts): one entry for every line of the corpus, in its order. */
interface Index {
  dim: number;
  corpusHash: string;
  lines: (null | { v: string; s?: string[]; q?: [sentence: number, vector: string, thing?: string][] })[];
}

/**
 * Under this the closest line is no answer (the model's own score, 0..1, of the question against the line or
 * against a question the line is filed under). Measured in the browser on 39 questions worded unlike the filed ones
 * and 50 the site cannot answer: 33 of the 39 are answered rightly, 1 arguably, 5 turned away; of the 50, 49 are
 * turned away (15 by the guard) and 1, about a job, is shown where to write. The builder wrote that set, not Jack
 * (NEW-WORDS.md).
 */
const FLOOR = 0.55;
/** A score under the floor, as it is printed: cut to two places, never rounded up to the floor itself. */
const under = (score: number) => Math.floor(Math.max(0, score) * 100) / 100;
/** Whether a line names a thing as a word of its own ("go" in "Do you write Go?", not in "going"). */
const names = (line: string, thing: string) => {
  const at = ` ${line.toLowerCase().replace(/[^a-z0-9+#.\-/]+/g, ' ')} `.replace(/[.?!]+ /g, ' ');
  return at.includes(` ${thing.toLowerCase()} `);
};

/**
 * @param onLoad  the model's arrival, as it comes (the worker reports it once, to whoever is listening then)
 * @param words   the site's passages, as the sheet already holds them (/craft/corpus.json: not fetched again)
 */
export function createBrain(onLoad: (s: Step) => void, words: () => Promise<AskChunk[]>, hash: string) {
  let worker: Worker | null = null;
  let seq = 0;
  const waiting = new Map<
    number,
    { resolve: (v: { vectors: Float32Array[]; pieces: string[][]; ms: number[] }) => void; reject: (e: Error) => void }
  >();
  let data: Promise<{
    lines: Line[];
    /** a line's vectors, by its place in the corpus (none: a line that is never an answer) */
    vec: Map<
      number,
      { v: Float32Array; s: Float32Array[]; q: [sentence: number, vector: Float32Array, thing?: string][] }
    >;
  }> | null = null;

  function start() {
    if (worker) return;
    worker = new Worker(new URL('./ask.worker.ts', import.meta.url), { type: 'module', name: 'ask' });
    worker.onmessage = (
      e: MessageEvent<{
        type: string;
        id?: number;
        loaded?: number;
        total?: number;
        ms?: number[];
        bytes?: number;
        vectors?: Float32Array[];
        pieces?: string[][];
        message?: string;
      }>,
    ) => {
      const m = e.data;
      if (m.type === 'progress') onLoad({ kind: 'load', loaded: m.loaded!, total: m.total!, done: false });
      else if (m.type === 'ready') onLoad({ kind: 'load', loaded: m.bytes!, total: m.bytes!, done: true });
      else if (m.type === 'vectors') {
        waiting.get(m.id!)?.resolve({ vectors: m.vectors!, pieces: m.pieces!, ms: m.ms! });
        waiting.delete(m.id!);
      } else if (m.type === 'error') {
        const err = new Error(m.message || 'the model could not run');
        if (m.id !== undefined) {
          waiting.get(m.id)?.reject(err);
          waiting.delete(m.id);
        } else {
          for (const w of waiting.values()) w.reject(err);
          waiting.clear();
        }
      }
    };
    worker.onerror = () => {
      for (const w of waiting.values()) w.reject(new Error('the model could not start'));
      waiting.clear();
      worker?.terminate();
      worker = null;
    };
    worker.postMessage({ type: 'load' });
  }
  const embed = (texts: string[]) =>
    new Promise<{ vectors: Float32Array[]; pieces: string[][]; ms: number[] }>((resolve, reject) => {
      start();
      const id = ++seq;
      waiting.set(id, { resolve, reject });
      worker!.postMessage({ type: 'embed', id, texts });
    });
  const load = () =>
    (data ??= (async () => {
      const [index, chunks] = await Promise.all([
        fetch('/ask/index.json').then((r) => r.json() as Promise<Index>),
        words(),
      ]);
      // the words are the build's own (the corpus); the index only says how they are measured
      const lines = linesOf(chunks);
      if (hash !== index.corpusHash || lines.length !== index.lines.length)
        throw new Error('the index is older than the words (npm run build:ask)');
      const vec = new Map(
        index.lines.flatMap((e, n) =>
          e
            ? [
                [
                  n,
                  {
                    v: unpackVector(e.v),
                    s: (e.s ?? []).map(unpackVector),
                    q: (e.q ?? []).map(([j, v, thing]): [number, Float32Array, string?] => [j, unpackVector(v), thing]),
                  },
                ] as const,
              ]
            : [],
        ),
      );
      return { lines, vec };
    })().catch((err: unknown) => {
      data = null; // (a fetch that failed is tried again with the next question)
      throw err;
    }));

  return {
    /** @param onStep  this question's own steps, as they happen */
    async ask(line: string, onStep: (s: Step) => void): Promise<Answer> {
      try {
        const [D, E] = await Promise.all([load(), embed([line])]);
        onStep({ kind: 'read', tokens: E.pieces[0]!.length });
        onStep({ kind: 'embed', dim: E.vectors[0]!.length, ms: E.ms[0]! });
        const whole = E.vectors[0]!;

        // the guard first: what the site keeps off its pages is not searched for
        if (isPrivate(line)) {
          onStep({ kind: 'guard' });
          return { kind: 'private' };
        }
        // every line that may answer: the question against the line itself, and against each question the line is
        // filed under (the closer of the two is the line's score)
        let hit: { l: Line; score: number; sentence: number } | null = null;
        let count = 0;
        const ranked: { l: Line; score: number }[] = [];
        for (const l of D.lines) {
          const v = D.vec.get(l.n);
          if (!v) continue;
          count += 1;
          let score = cosine(whole, v.v),
            sentence = -1;
          for (const [j, qv, thing] of v.q) {
            // (a question about a listed thing, "Do you know Java?", counts only when the visitor names the thing)
            if (thing && !names(line, thing)) continue;
            const c = cosine(whole, qv);
            if (c > score) {
              score = c;
              sentence = j;
            }
          }
          if (!hit || score > hit.score) hit = { l, score, sentence };
          ranked.push({ l, score });
        }
        // the three closest, one per place on a page (two lines of one section are one candidate)
        ranked.sort((p, q) => q.score - p.score);
        const top: { source: string; href: string; score: number }[] = [];
        for (const r of ranked) {
          if (top.length >= 3) break;
          if (!top.some((t) => t.source === where(r.l)))
            top.push({ source: where(r.l), href: hrefOf(r.l), score: Math.max(0, r.score) });
        }
        onStep({ kind: 'search', lines: count, floor: FLOOR, top });
        if (!hit || hit.score < FLOOR) return { kind: 'unknown', score: under(hit?.score ?? 0), floor: FLOOR };

        // what is shown, word for word: the sentence the question was filed under; or the line, when it is not
        // long; or a long line's closest sentence (shape.ts adds the sentence it leans on, and a list's neighbours)
        const { l } = hit;
        const ss = sentences(l.text);
        let at = hit.sentence;
        if (at < 0 && l.text.length > LONG && ss.length > 1) {
          const sv = D.vec.get(l.n)?.s ?? [];
          at = 0;
          for (let i = 1; i < Math.min(ss.length, sv.length); i++)
            if (cosine(whole, sv[i]!) > cosine(whole, sv[at]!)) at = i;
        }
        return { kind: 'answer', ...shape(D.lines, l, at) };
      } catch {
        return { kind: 'error' };
      }
    },
  };
}
export type Brain = ReturnType<typeof createBrain>;
