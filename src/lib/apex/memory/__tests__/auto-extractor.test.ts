import { describe, it, expect } from 'vitest';
import { validateMemories, shouldAutoApprove, AUTO_APPROVE_THRESHOLD } from '../auto-extractor';

describe('validateMemories', () => {
  const goodMemory = {
    kind: 'contraindicacao',
    content: 'Alérgico a frutos do mar',
    tags: ['alergia', 'alimentar'],
    importance: 5,
    confidence: 0.95,
    source_message: 'Já tive choque anafilático com camarão',
  };

  it('accepts well-formed array', () => {
    const result = validateMemories({ memories: [goodMemory] });
    expect(result).toHaveLength(1);
    expect(result[0].kind).toBe('contraindicacao');
    expect(result[0].importance).toBe(5);
  });

  it('returns empty when no memories', () => {
    const result = validateMemories({ memories: [] });
    expect(result).toEqual([]);
  });

  it('rejects invalid kind', () => {
    const result = validateMemories({
      memories: [{ ...goodMemory, kind: 'invalido' }],
    });
    expect(result).toEqual([]);
  });

  it('rejects content too short', () => {
    const result = validateMemories({
      memories: [{ ...goodMemory, content: 'oi' }],
    });
    expect(result).toEqual([]);
  });

  it('clamps importance to 1-5', () => {
    const result = validateMemories({
      memories: [{ ...goodMemory, importance: 99 }],
    });
    expect(result[0].importance).toBe(5);
  });

  it('clamps confidence to 0-1', () => {
    const result = validateMemories({
      memories: [{ ...goodMemory, confidence: 5.0 }],
    });
    expect(result[0].confidence).toBe(1);
  });

  it('caps at 5 memories per call (anti-spam)', () => {
    const many = Array(10).fill(goodMemory);
    const result = validateMemories({ memories: many });
    expect(result).toHaveLength(5);
  });

  it('mixes valid and invalid, returns only valid', () => {
    const result = validateMemories({
      memories: [
        goodMemory,
        { ...goodMemory, kind: 'unknown' },
        { ...goodMemory, content: 'curto' },
        { ...goodMemory, content: 'Prefere treino curto pela manhã' },
      ],
    });
    expect(result).toHaveLength(2);
  });

  it('throws on non-object input', () => {
    expect(() => validateMemories('nope')).toThrow();
  });

  it('throws when memories is not array', () => {
    expect(() => validateMemories({ memories: 'oops' })).toThrow();
  });
});

describe('shouldAutoApprove', () => {
  it(`returns true for confidence >= ${AUTO_APPROVE_THRESHOLD}`, () => {
    expect(shouldAutoApprove(0.85)).toBe(true);
    expect(shouldAutoApprove(0.95)).toBe(true);
    expect(shouldAutoApprove(1.0)).toBe(true);
  });

  it('returns false for confidence below threshold', () => {
    expect(shouldAutoApprove(0.84)).toBe(false);
    expect(shouldAutoApprove(0.5)).toBe(false);
    expect(shouldAutoApprove(0)).toBe(false);
  });
});
