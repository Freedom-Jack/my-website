import { describe, expect, it } from 'vitest';
import { ask } from '@content/pages/ask';
import { resumePage } from '@content/pages/resume';
import resume from '@content/resume.json';
import { fileQuestions, filedKey } from '@/features/ask/filed';
import { isPrivate } from '@/features/ask/guard';
import { linesOf, type AskChunk } from '@/features/ask/lines';
import { first, type Words } from '@/features/ask/mind';
import { QUESTIONS } from '@/features/ask/questions';
import { publicChunk } from '@/features/craft/build';
import { buildCorpus } from '@/features/craft/corpus';

const corpus = buildCorpus('work');
const chunks = corpus.chunks.map(publicChunk) as unknown as AskChunk[];
const lines = linesOf(chunks);
const words: Words = { hash: corpus.hash, chunks, lines, bytes: 0 };
const everyLine = new Set(lines.map((l) => l.text));

function answersFor(question: string) {
  const found = first(question, words);
  expect(found.kind, question).toBe('filed');
  return found.kind === 'filed' ? found.answers : [];
}

describe('step 0: the examples are filed questions', () => {
  const examples = [...new Set(ask.examples)];
  it('offers three distinct examples', () => {
    expect(ask.examples.length).toBe(3);
    expect(new Set(ask.examples.map(filedKey)).size).toBe(3);
  });
  for (const q of examples) {
    it(`"${q}" is answered at once, with his own line and where it stands`, () => {
      const answers = answersFor(q);
      expect(answers).toHaveLength(1);
      const answer = answers[0]!;
      // his words, word for word: a line of the site, or one sentence of one
      expect(answer.said.trim()).not.toBe('');
      expect(
        [...everyLine].some((l) => l.includes(answer.said)),
        `"${answer.said.slice(0, 60)}…" is not a line of the site`,
      ).toBe(true);
      for (const beside of [...answer.before, ...answer.after]) expect(everyLine.has(beside)).toBe(true);
      // its source: "Page · Section", a link into the site, a place on the scroll
      expect(answer.source).toMatch(/\S · \S/);
      expect(answer.href).toMatch(/^\/(?:[a-z-]+\/)*(?:#[\w-]+)?$/);
      expect(answer.stretch).toBeGreaterThanOrEqual(0);
      expect(answer.stretch).toBeLessThanOrEqual(4);
      expect(answer.place).not.toBe('');
    });
  }
  it('reads a filed question whatever its case, spacing or final punctuation', () => {
    const q = ask.examples[1]!;
    for (const typed of [q.toUpperCase(), `  ${q.replace(/\s+/g, '   ')}  `, q.replace(/\?$/, ''), `${q}!!`])
      expect(first(typed, words).kind, typed).toBe('filed');
    expect(filedKey('  What’s  NEW?! ')).toBe("what's new");
  });
  it('files every question under all its designated passages', () => {
    const filed = fileQuestions(lines);
    for (const [opens, qs] of QUESTIONS) {
      for (const q of qs) {
        const entries = filed.get(filedKey(q));
        expect(
          entries?.some(({ l }) => l.text.includes(opens)),
          q,
        ).toBe(true);
      }
    }
    for (const entries of filed.values()) for (const { l } of entries) expect(l.answers).toBe(true);
  });
});

describe('broad and specific résumé questions', () => {
  const skills = resume.skills.map((s) => ({ said: s.keywords.join(', '), source: 'Résumé · Skills' }));
  const certificates = resume.certificates.map((c) => ({ said: c.name, source: 'Résumé · Certifications' }));
  const banks = resume.work.flatMap((role) =>
    role.highlights
      .filter((line) => /\b(TD Bank|RBC)\b/.test(line))
      .map((said) => ({ said, source: `Résumé · Experience: ${role.position}` })),
  );
  it('quotes every relevant passage in résumé order with its original source', () => {
    expect(answersFor('What is your tech stack?')).toMatchObject(skills);
    expect(answersFor('What certifications do you have?')).toMatchObject(certificates);
    expect(answersFor('Which banks have you worked with?')).toMatchObject(banks);
    expect(answersFor('  WHICH BANKS   have you worked with?! ')).toMatchObject(banks);
  });
  it('limits a specific question to the matching passage', () => {
    expect(ask.examples).toContain('Which languages do you code in?');
    expect(answersFor('Which languages do you code in?')).toMatchObject([skills[0]]);
    expect(answersFor('What AI frameworks do you use?')).toMatchObject([skills[1]]);
    expect(answersFor('Do you know Python?')).toMatchObject([skills[0]]);
    expect(answersFor('Are you Azure certified?')).toMatchObject([certificates[0]]);
    expect(answersFor('Are you Google Cloud certified?')).toMatchObject([certificates[1]]);
    expect(answersFor('What do you do for TD Bank?')).toMatchObject([banks[0]]);
    expect(answersFor('Have you worked with RBC?')).toMatchObject([banks[1]]);
  });
  it('distinguishes grades, academic honors and the full university record', () => {
    const education = resume.education[0]!;
    const quote = (said: string) => ({ said, source: 'Résumé · Education', href: '/resume/#cv-edu-title' });
    const gpa = quote(resumePage.gpa.replace('{score}', education.score));
    const honors = education.honors.map(quote);
    for (const q of ['What were your grades like?', 'What was your GPA?', 'What is your GPA?', 'GPA'])
      expect(answersFor(q)).toMatchObject([gpa]);
    expect(answersFor('How did you do at university?')).toMatchObject([gpa, ...honors]);
    expect(answersFor('What academic honors did you receive?')).toMatchObject(honors);
    expect(answersFor("Did you make the Dean's List?")).toMatchObject([honors[1]]);
  });
});

describe('the guard, and step 1', () => {
  it('turns a private matter away before anything is searched', () => {
    for (const q of [
      'What is your salary?',
      'How old are you?',
      'What is your phone number?',
      'Are you married?',
      // (where he lives is not on the site, not even the city: his word, 2026-12-01)
      'Where do you live?',
      'What city are you in?',
      'Are you in Madrid?',
      'Is Qijin Xu based in Kyoto?',
      'Where does Jack live?',
      'Does he reside near Paris?',
      'Which province is that?',
      'What time zone are you in?',
    ]) {
      expect(isPrivate(q), q).toBe(true);
      expect(first(q, words).kind, q).toBe('private');
    }
    expect(isPrivate('What did you build for insurers?')).toBe(false);
    expect(isPrivate('Where can I read the project summary?')).toBe(false);
  });
  it('answers anything else typed with places, never with a line as his answer', () => {
    // (the sheet's own placeholder: not a filed question)
    const f = first('Kubernetes', words);
    expect(f.kind).toBe('places');
    if (f.kind !== 'places') return;
    expect(f.passages).toBe(chunks.length);
    expect(f.places.length).toBeGreaterThan(0);
    expect(f.places.length).toBeLessThanOrEqual(3);
    for (const p of f.places) {
      expect(p.source).toMatch(/\S · \S/);
      expect(p.href.startsWith('/')).toBe(true);
      // the snippet is the line's own words, with the matched ones marked
      expect(p.snippet.some(([, hit]) => hit)).toBe(true);
      const shown = p.snippet
        .map(([t]) => t)
        .join('')
        .replace(/^… | …$/g, '');
      expect(
        [...everyLine].some((l) => l.includes(shown)),
        shown,
      ).toBe(true);
    }
  });
  it('finds nothing for words the site does not hold, and says so', () => {
    const f = first('piano', words);
    expect(f.kind).toBe('places');
    if (f.kind === 'places') expect(f.places).toEqual([]);
  });
});
