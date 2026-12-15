/**
 * Step 1, a search by word: BM25 over the site's passages (features/craft/text.ts, the same code the build measures
 * the search with), built here in the browser from the words the sheet has already fetched. What it finds is shown
 * as places, never as his answer: a passage's closest line, where it stands, and the words that matched.
 */
import { buildIndex, matchedWords, search } from '@/features/craft/text';
import { sentences, type AskChunk, type Line } from './lines';
import { hrefOf, where } from './shape';

export interface Place {
  id: string;
  /** "Page · Section" */
  source: string;
  href: string;
  /** the line's words around the first match, cut into runs: [words, matched] */
  snippet: [text: string, hit: boolean][];
  place: string;
  stretch: number;
  u: number | null;
}

// Work pairs an introduction with a short illustrated result. For a question
// about a quantity or a milestone, require that kind of evidence in the text.
// Exclude durations from counts. A check every five minutes does not mean five checks.
const count = new RegExp(
  '\\b(?:\\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|' +
    'thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|' +
    'fifty|sixty|seventy|eighty|ninety|hundred|thousand)\\b(?! (?:seconds?|minutes?|hours?|days?)\\b)',
  'i',
);
const evidence: { cue: RegExp; needs: RegExp; ignore?: RegExp }[] = [
  {
    cue: /\b(?:how often|how frequently|how many (?:seconds|minutes|hours)|frequency|cadence|intervals?|schedule)\b/g,
    needs: /\b(?:seconds?|minutes?|hours?|hourly|daily|weekly|monthly)\b/i,
    // A verb like "checks" gives no evidence for the thing being checked.
    ignore: /\b(?:check|poll|monitor|refresh|updat)(?:s|es|ed|e|ing)?\b|\b(?:data )?sources?\b/g,
  },
  { cue: /\b(?:how many|number of|numbers|count|total)\b/g, needs: count },
  {
    cue: /\b(?:next(?= (?:for|on|in|after)\b|$)|next steps?|progress(?:ed)?|roadmap|status|milestones?|(?:future )?plans?|planned|upcoming|how far(?: along)?)\b/g,
    ignore: /\b(?:comes?|came|coming|phases?|stages?)\b/g,
    needs: /\b(?:steps?|stages?|milestones?|completed?|planned|upcoming|(?:was|is|comes?) next)\b/i,
  },
  {
    cue: /\b(?:results?|outcomes?|findings?|performance|perform(?:ed)?|how well|worked|effective(?:ness)?|accuracy|accurate)\b/g,
    needs: /\b(?:results?|outcomes?|gains?|matched|passed|failed)\b/i,
  },
];

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']s\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// The shared stemmer strips one suffix. Ask for both forms of a noun ending
// in -ing so that a singular query can find a plural in the passage.
function termsOf(query: string) {
  const text = query.replace(/\b([a-z]{3,}ing)s?\b/g, '$1 $1s');
  return [...buildIndex([{ id: 'question', text }]).df.keys()];
}

function projectQuestion(q: string, projects: AskChunk[]) {
  const question = ' ' + plain(q) + ' ';
  let topic = question;
  const named: AskChunk[] = [];
  for (const c of projects) {
    const heading = plain(c.section);
    const title = [heading, heading.replaceAll(' ', '')].map((s) => ' ' + s + ' ').find((s) => question.includes(s));
    if (!title) continue;
    named.push(c);
    topic = topic.replaceAll(title, ' ');
  }
  topic = topic.trim().replace(/ +/g, ' ');
  const intent = evidence.find(({ cue }) => topic.match(cue));
  const needs = intent?.needs;
  if (!named.length) return { named, needs, topic };

  // A title narrows the search. It cannot substantiate an unrelated claim.
  const marked = termsOf(topic);
  if (intent) topic = topic.replace(intent.cue, ' ');
  if (intent?.ignore) topic = topic.replace(intent.ignore, ' ');
  topic = topic.replace(
    /\b(?:tell|please|describe|explain|overview|summary|show|project|work|compare|vs|versus)\b/g,
    ' ',
  );
  const explain = named.length === 1 && !needs && /\b(?:why|when|what happens if|under what conditions?)\b/.test(topic);
  return { named, needs, terms: termsOf(topic), marked, explain };
}

// A role can span several passages. Check the employer or client against that
// role, but quote only a line that actually gives a team size.
const teamCount = new RegExp('\\bteam (?:of|has|had) (?:(?:about|around|roughly|approximately) )?' + count.source, 'i');

function teamSize(topic: string, lines: Line[]) {
  const people = /\b(?:how many|number of) (?:people|(?:team )?members?)\b/.test(topic);
  const size = /\b(?:how big|how large|size)\b/.test(topic);
  if (!people && !size) return [];
  if (!/\bteam\b/.test(topic) && !(people && /\b(?:lead|led|guide|guided)\b/.test(topic))) return [];
  const scope = termsOf(
    topic.replace(/\b(?:many|big|large|size|number|team|members?|people|lead|led|guide|guided)\b/g, ' '),
  );
  return lines.filter(
    (l) =>
      l.answers &&
      l.chunk.page === 'Résumé' &&
      teamCount.test(l.text) &&
      scope.every((term) =>
        lines.some(
          (x) => x.chunk.page === l.chunk.page && x.section === l.section && matchedWords(x.text, [term]).length,
        ),
      ),
  );
}

// Preserve a possible condition in the project's own words. Only pair it
// with a result when the two share a term the visitor asked about.
function hasCondition(rows: Line[], result: Line, terms: string[]) {
  if (rows.length !== 2) return false;
  const other = rows.find((l) => l !== result);
  if (!other?.answers || other.section !== result.section || other.anchor !== result.anchor) return false;
  const shared = terms.filter((term) => matchedWords(result.text, [term]).length);
  return sentences(other.text).some((s) => /\b(?:when|if|unless)\b/i.test(s) && matchedWords(s, shared).length);
}

function supports(text: string, terms: string[], needs?: RegExp) {
  // A number in another sentence may count an entirely different thing.
  const pieces = needs === count ? text.split(/[.!?]\s+/) : [text];
  return pieces.some((s) => (!needs || needs.test(s)) && (!terms.length || matchedWords(s, terms).length > 0));
}

/** A word as text.ts's matchedWords returns it: without the punctuation round it. */
const core = (w: string) => w.replace(/^[^\w%]+|[^\w%+]+$/g, '');

function snippetOf(text: string, matched: Set<string>, room = 124): Place['snippet'] {
  const words = text.split(/\s+/);
  const first = Math.max(
    0,
    words.findIndex((w) => matched.has(core(w))),
  );
  // a short line whole; a long one from a little before its first matched word
  let from = 0,
    to = words.length;
  if (text.length > room) {
    from = Math.max(0, first - 4);
    let n = 0;
    to = from;
    while (to < words.length && n + words[to]!.length <= room) n += words[to++]!.length + 1;
    while (from > 0 && n + words[from - 1]!.length <= room) n += words[--from]!.length + 1;
  }
  const out: Place['snippet'] = [];
  const push = (t: string, hit: boolean) => {
    const last = out[out.length - 1];
    if (last && last[1] === hit) last[0] += t;
    else out.push([t, hit]);
  };
  if (from > 0) push('… ', false);
  words.slice(from, to).forEach((w, i) => {
    const c = core(w);
    if (i) push(' ', false);
    if (c && matched.has(c)) {
      const at = w.indexOf(c);
      if (at > 0) push(w.slice(0, at), false);
      push(c, true);
      if (at + c.length < w.length) push(w.slice(at + c.length), false);
    } else push(w, false);
  });
  if (to < words.length) push(' …', false);
  return out;
}

function place(l: Line, words: Set<string>, whole?: string): Place {
  const c = l.chunk;
  return {
    id: c.id,
    source: where(l),
    href: hrefOf(l),
    snippet: snippetOf(whole ?? l.text, words, whole?.length),
    place: c.place,
    stretch: c.stretch,
    u: c.u,
  };
}

export function makeSearch(chunks: AskChunk[], lines: Line[]) {
  const projects = chunks.filter((c) => c.page === 'Work');
  // A project name may appear only in its heading.
  const index = buildIndex(chunks.map((c) => (c.page === 'Work' ? { ...c, text: `${c.section} ${c.text}` } : c)));
  const byId = new Map(chunks.map((c) => [c.id, c]));
  const of = new Map<AskChunk, Line[]>();
  for (const l of lines) of.set(l.chunk, [...(of.get(l.chunk) ?? []), l]);
  return {
    passages: chunks.length,
    /** The close matches, strongest first. */
    query(q: string, k = 3): Place[] {
      // A single exact skill can fall below the larger demo corpus's BM25 threshold.
      // These are labelled word matches. Only the separate semantic model suggests an answer.
      const { named, terms, needs, marked, topic, explain } = projectQuestion(q, projects);
      const team = topic ? teamSize(topic, lines) : [];
      if (team.length) return team.slice(0, k).map((l) => place(l, new Set(matchedWords(l.text, ['team'])), l.text));
      const hits = marked ? named.map(({ id }) => ({ id, matched: marked })) : search(index, q, index.n);
      return hits
        .flatMap((h) => {
          const c = byId.get(h.id);
          if (!c) return [];
          const project = c.page === 'Work';
          // the passage's line that holds the most of the matched words (the first, when two hold as many)
          let best: { l: Line; words: Set<string> } | null = null;
          const rows = of.get(c) ?? [];
          for (const l of rows) {
            if (project && (!l.answers || !supports(l.text, terms ?? h.matched, needs))) continue;
            const words = new Set(matchedWords(l.text, h.matched));
            if (!best || words.size > best.words.size) best = { l, words };
          }
          if (!best) return [];
          if (explain && hasCondition(rows, best.l, terms))
            return [place(best.l, new Set(matchedWords(c.text, h.matched)), c.text)];
          // Keep the complete caption, including qualifications after a number.
          return [place(best.l, best.words, project ? best.l.text : undefined)];
        })
        .slice(0, k);
    },
  };
}
