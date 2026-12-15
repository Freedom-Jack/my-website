import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import snapshot from '@content/projects/snapshot.json';
import { matchesEdition } from '@/features/projects/edition';
import { selection } from '@content/projects/selection';
import { openProjects, selectionNotes } from '@/features/projects/source';

describe('the illustrated selection on Work', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('requires the same source files for the captions and the searchable excerpts', () => {
    expect(matchesEdition(snapshot)).toBe(true);
    const [first, ...others] = snapshot.projects;
    expect(matchesEdition({ ...snapshot, projects: [{ ...first!, at: 'changed' }, ...others] })).toBe(false);
    expect(matchesEdition({ ...snapshot, projects: [first!, first!, ...others.slice(1)] })).toBe(false);
    expect(matchesEdition({ ...snapshot, projects: others })).toBe(false);
  });

  it('only annotates the matching local edition, order, drawing and still', async () => {
    vi.stubEnv('NEXT_PUBLIC_INK_QA', '1');
    const open = await openProjects();
    expect(selectionNotes(open)).toEqual(Object.values(selection.projects).map((entry) => entry.notes));
    expect(selectionNotes({ ...open, live: true })).toBeUndefined();
    expect(selectionNotes({ ...open, read: '2000-01-01' })).toBeUndefined();
    expect(selectionNotes({ ...open, projects: open.projects.toReversed() })).toBeUndefined();
    expect(selectionNotes({ ...open, projects: open.projects.slice(0, -1) })).toBeUndefined();
    const [first, ...rest] = open.projects;
    for (const change of [{ still: '/old.svg' }, { moving: '/new.svg' }, { width: 480 }]) {
      const figure = { ...first.figure!, ...change };
      expect(selectionNotes({ ...open, projects: [{ ...first, figure }, ...rest] })).toBeUndefined();
    }
  });

  it('distinguishes maintenance from planned recall on the chart and in the plain caption', () => {
    const { notes, caption } = selection.projects['northstar-agent-memory'];
    const labels = notes.labels.map(([label]) => label.replace('\n', ' '));
    expect(labels.slice(3, 5)).toEqual(['Maintenance', 'Recall planned']);
    expect(caption).toMatch(/maintenance.*next.*recall/i);
  });

  it('selects each of the 59 tip positions exactly once, including every unmeasured tip', () => {
    const all = selection.projects.briefbench!.notes.labels.map(([label, , , detail]) => {
      if (typeof detail.area === 'string') throw new Error(label);
      const dots = detail.area.dots;
      expect(dots).toHaveLength(parseInt(label, 10));
      return dots.map(
        ([x, y]) => [Math.round(7 + (x - 480) / (54 * 1.14)), Math.round(1.5 + (y - 270) / (72 * 1.14))] as const,
      );
    });
    expect(all.map((group) => group.length)).toEqual([4, 47, 5, 3]);
    const cells = all.flat().map(([i, j]) => 15 * j + i);
    expect(cells.toSorted((a, b) => a - b)).toEqual(Array.from({ length: 59 }, (_, i) => i));
  });

  it('positions labels on the original sheet and waits for the last mark of each replay', () => {
    // Check the counts independently so a missing label and its missing leader cannot cancel out.
    const counts: Record<string, [labels: number, leaders: number]> = {
      'northstar-agent-memory': [6, 6],
      'ai-stock-insight': [3, 3],
      briefbench: [4, 4],
      'logic-foundry': [4, 3], // The 50 records are labelled directly above the group.
    };
    for (const [repo, { at, notes }] of Object.entries(selection.projects)) {
      const drawing = readFileSync(path.join('public', 'showcase', repo, at, 'figure.svg'), 'utf8');
      const times = [...drawing.matchAll(/--at:(\d+)ms;--t:(\d+)ms/g)];
      expect(Math.max(...times.map(([, start, duration]) => Number(start) + Number(duration))), repo).toBe(
        notes.duration,
      );
      const [labelCount, leaderCount] = counts[repo];
      expect(notes.labels, repo).toHaveLength(labelCount);
      expect(notes.leaders.match(/M/g), repo).toHaveLength(leaderCount);
      for (const [label, x, y] of notes.labels) {
        expect(x > 0 && x < 960 && y > 0 && y < 540, label).toBe(true);
      }
    }
  });
});
