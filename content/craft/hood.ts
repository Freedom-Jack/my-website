/**
 * The archived cases introduce each demonstration in the page. Its data is loaded
 * when the reader reaches it. Values in braces are measured in the demo itself.
 */
export const hood = {
  lineage: {
    tie: 'This diagram traces the passages in the demo back to their source files.',
    case: 'data-operations',
    /** the one plain line after the tie */
    result: 'At {commit}, {files} files supplied {passages} passages for the search, vocabulary and evaluation.',
    /** the fold that holds the list, under the drawing */
    listFold: 'Read the record as a list',
    drawing: 'The same record, drawn',
    edges: {
      joined: 'run together from',
      indexed: 'built from',
      learned: 'learned from',
      counted: 'counted over',
      resolved: 'resolved against',
      scored: 'scored with',
      shown: 'shown from',
    },
  },
  mask: {
    /** the piece's first line: its tie to a production claim, then the link to that case (content/work/proprietary-language-agent.mdx) */
    tie: 'Watch a grammar limit the next token as the demo writes a case record.',
    case: 'proprietary-language-agent',
    result:
      'The grammar blocks {top}, the highest-scoring token. It allows {n} of {v} tokens. The leading choices are {a} and {b}.',
    /** NEW WORDS (for Jack): the second sentence, and with it `strip`'s last clause, `next` and `own`. */
    what: 'The demo learns its vocabulary from the archive and scores tokens by how often one follows another. At each step it takes the next token from the original record and shows which other choices the grammar would allow. A valid record can still contain errors.',
    record: 'The record so far',
    state: 'Inside',
    strip: 'The five highest-scored tokens at this step, the five best legal ones, and the record’s own next token',
    legal: 'legal',
    blocked: 'blocked',
    next: 'Take the next token',
    /** the record's own next token, said to screen readers beside its row in the strip */
    own: 'the record’s next token',
    again: 'Start again',
    /** the record writes itself, one token at a time, once it is on screen; these stop and resume it */
    pause: 'Pause',
    resume: 'Go on',
    done: 'The record is complete and valid against the grammar.',
    grammar: 'The grammar',
    of: 'of',
  },
  eval: {
    /** the piece's first line: its tie to a production claim, then the link to that case (content/work/rag-assistant.mdx) */
    tie: 'Try a set of sample questions against the keyword search in this archive.',
    case: 'rag-assistant',
    result: 'On {n} questions the search returns the right passage first {at1} and in the top three {at3}.',
    author: 'These examples were written for this demonstration. The results describe this set of questions only.',
    columns: { q: 'Question', rank: 'Right passage at', top: 'First result' },
    misses: 'Misses (the right passage not in the top three)',
    /** the fold that holds every question and its result, under the dots */
    every: 'Every question and its result',
    /** over the dots while the questions are being run, here, in the reader's browser */
    running: 'Running the {n} questions in your browser…',
    ran: 'Your browser ran {n} questions in {ms} ms.',
    dots: 'The questions, one mark each',
    first: 'right passage first',
    third: 'in the top three',
    miss: 'missed',
    none: 'none',
    notFound: 'not in the top three',
    n: 'n',
  },
} as const;
