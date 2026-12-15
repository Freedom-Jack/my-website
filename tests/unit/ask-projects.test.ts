import { describe, expect, it } from 'vitest';
import { selection } from '@content/projects/selection';
import { linesOf, type AskChunk } from '@/features/ask/lines';
import { first, type Words } from '@/features/ask/mind';
import { makeSearch } from '@/features/ask/search';
import { publicChunk } from '@/features/craft/build';
import { buildCorpus } from '@/features/craft/corpus';

const corpus = buildCorpus('work');
const chunks = corpus.chunks.map(publicChunk) as unknown as AskChunk[];
const words: Words = { hash: corpus.hash, chunks, lines: linesOf(chunks), bytes: 0 };

function passages(question: string) {
  const found = first(question, words);
  expect(found.kind, question).toBe('places');
  return found.kind === 'places' ? found.places : [];
}

describe('keyword questions about a named project', () => {
  it.each([
    ['How many tips helped in briefbench?', 'briefbench'],
    ['How many prompting tips worked in BriefBench?', 'briefbench'],
    ['What were briefbench’s results?', 'briefbench'],
    ['How often does Stock Insight check for filings?', 'ai-stock-insight'],
    ['How frequently are filings checked by Stock Insight?', 'ai-stock-insight'],
    ['What is the polling interval for Stock Insight?', 'ai-stock-insight'],
    ['Stock Insight: filing check frequency?', 'ai-stock-insight'],
    ['What is next for Northstar?', 'northstar-agent-memory'],
    ['What comes next in Northstar?', 'northstar-agent-memory'],
    ['Northstar’s roadmap', 'northstar-agent-memory'],
    ['What are Northstar’s future plans?', 'northstar-agent-memory'],
    ['How many Logic Foundry cases matched?', 'logic-foundry'],
    ['How many test cases did Logic Foundry abstain on?', 'logic-foundry'],
    ['Logic Foundry results', 'logic-foundry'],
  ])('returns the entire supporting caption for "%s"', (q, repo) => {
    const places = passages(q);
    expect(places).toHaveLength(1);
    const place = places[0]!;
    expect(place.href).toBe(`/work/#row-${repo}`);
    expect(place.source).toBe(`Work · ${chunks.find((c) => c.id === place.id)!.section}`);
    expect(place.snippet.map(([text]) => text).join('')).toBe(selection.projects[repo]!.caption);
  });

  it('keeps a general introduction and a specific non-numeric question on the right project', () => {
    for (const q of ['Tell me about Logic Foundry', 'How does Logic Foundry route new tickets?']) {
      const places = passages(q);
      expect(places).toHaveLength(1);
      expect(places[0]!.snippet.map(([text]) => text).join('')).toBe(selection.projects['logic-foundry']!.line);
    }
  });

  it.each([
    'Why did Logic Foundry abstain on eight test cases?',
    'What happens when Logic Foundry abstains in a test case?',
  ])('keeps the possible condition alongside the observed result for "%s"', (q) => {
    const project = selection.projects['logic-foundry']!;
    const places = passages(q);
    expect(places).toHaveLength(1);
    expect(places[0]!.href).toBe('/work/#row-logic-foundry');
    expect(places[0]!.snippet.map(([text]) => text).join('')).toBe([project.line, project.caption].join(' '));
  });

  it.each([
    'How many paying customers does Northstar have?',
    'Why does Logic Foundry use Kubernetes?',
    'Does briefbench use Kubernetes?',
    'How often is Logic Foundry updated?',
    'What is next for Stock Insight?',
    'Which banks use Northstar?',
    'How often does Stock Insight check for rain?',
    'How many tests were run for Northstar?',
    'How many filings did Stock Insight find?',
    'Does StockInsight use Kubernetes?',
  ])('does not substitute an introduction or a different source for "%s"', (q) => {
    expect(passages(q)).toEqual([]);
  });

  it('keeps both projects when asked to compare them', () => {
    const names = passages('Compare briefbench and Northstar').map((p) => p.source);
    expect(names.sort()).toEqual(['Work · Northstar', 'Work · briefbench']);
  });

  it('distinguishes the next conversation from the next milestone', () => {
    const [match] = passages('What does Northstar do in the next AI chat?');
    expect(match!.snippet.map(([text]) => text).join('')).toBe(selection.projects['northstar-agent-memory']!.line);
  });

  it('still checks privacy before project keywords', () => {
    expect(first('Northstar salary', words).kind).toBe('private');
  });

  it('uses the heading and evidence in the supplied corpus, independent of line order', () => {
    const caption = 'Three tasks passed on the first attempt.';
    const intro = 'Try a task in a new session.';
    const sample: AskChunk = {
      ...chunks[0]!,
      id: 'sample',
      section: 'Sample Desk',
      text: `${caption} ${intro}`,
      units: [
        { end: caption.length, section: 0 },
        { end: caption.length + intro.length + 1, section: 0 },
      ],
    };
    const all = [sample, ...chunks];
    const lookup = makeSearch(all, linesOf(all));
    const match = lookup.query('How many tasks passed in Sample Desk?');
    expect(match.map((m) => m.source)).toEqual(['Work · Sample Desk']);
    expect(match[0]!.snippet.map(([text]) => text).join('')).toBe(caption);
    expect(match[0]!.snippet.filter(([, hit]) => hit).map(([word]) => word)).toEqual(['tasks', 'passed']);
    expect(lookup.query('Sample desktop')).toEqual([]);
  });
});

describe('team size in the résumé', () => {
  const team = words.lines.find((l) => l.text.includes('cross-functional team'))!;

  it.each([
    'How many people did you lead at CGI?',
    'How large was your team at CGI?',
    'How many team members did you guide?',
  ])('quotes the complete highlight with its role for "%s"', (q) => {
    const [place] = passages(q);
    expect(place!.source).toBe([team.chunk.page, team.section].join(' · '));
    expect(place!.snippet.map(([text]) => text).join('')).toBe(team.text);
  });

  it.each([
    'How many direct reports did you have at CGI?',
    'How many people did you lead at a competing company?',
    'How many people use the chatbot?',
  ])('does not infer a headcount for "%s"', (q) => {
    for (const place of passages(q))
      expect(place.snippet.map(([text]) => text).join('')).not.toContain('team of about');
  });
});
