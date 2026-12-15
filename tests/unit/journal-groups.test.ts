import { describe, expect, it } from 'vitest';
import { continuesDay } from '@/features/writing/journal';

describe('Journal day groups', () => {
  const approved = { date: '2026-12-12', draft: false };
  const draft = { ...approved, draft: true };

  it('starts a fresh group at either change in approval, even on the same day', () => {
    expect(continuesDay(draft, approved)).toBe(false);
    expect(continuesDay(approved, draft)).toBe(false);
  });

  it('shares the date only within a run of entries of the same kind', () => {
    expect(continuesDay(undefined, draft)).toBe(false);
    expect(continuesDay(draft, draft)).toBe(true);
    expect(continuesDay(approved, approved)).toBe(true);
    expect(continuesDay(approved, { ...approved, date: '2025-12-12' })).toBe(false);
  });
});
