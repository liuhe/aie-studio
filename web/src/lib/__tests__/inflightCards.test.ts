import { describe, expect, it } from 'vitest';
import { mergeInflightToolCards } from '../inflightCards';

const tool = (toolCallId: string, status: string) => ({ id: toolCallId, role: 'tool', toolCallId, status });
const user = (id: string) => ({ id, role: 'user', status: undefined as string | undefined, toolCallId: undefined as string | undefined });

describe('mergeInflightToolCards', () => {
  it('keeps pending / in_progress tool cards the DB rebuild lacks, after the history', () => {
    const prev = [user('u1'), tool('t1', 'completed'), tool('ask', 'pending'), tool('t2', 'in_progress')];
    const built = [user('u1'), tool('t1', 'completed')];
    const out = mergeInflightToolCards(built, prev);
    expect(out.map((m) => m.id)).toEqual(['u1', 't1', 'ask', 't2']);
  });
  it('does not duplicate cards the DB already has, nor carry finished ones', () => {
    const prev = [tool('ask', 'pending'), tool('t9', 'completed'), tool('tf', 'failed')];
    const built = [tool('ask', 'completed')];
    expect(mergeInflightToolCards(built, prev)).toBe(built);
  });
  it('is a no-op when nothing was in flight', () => {
    const built = [user('u1')];
    expect(mergeInflightToolCards(built, [user('u0')])).toBe(built);
  });
});
