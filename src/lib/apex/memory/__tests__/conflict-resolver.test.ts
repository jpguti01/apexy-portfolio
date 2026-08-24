import { describe, it, expect } from 'vitest';
import {
  validateResolution,
  shouldAutoArchive,
  AUTO_ARCHIVE_THRESHOLD,
} from '../conflict-resolver';

describe('validateResolution', () => {
  it('accepts hasConflict=true with all fields', () => {
    const result = validateResolution({
      hasConflict: true,
      archivedMemoryId: 'abc-123',
      resolutionKind: 'contradiction',
      reason: 'Paciente fez teste e tolera lactose',
      confidence: 0.92,
    });
    expect(result.hasConflict).toBe(true);
    expect(result.archivedMemoryId).toBe('abc-123');
    expect(result.resolutionKind).toBe('contradiction');
    expect(result.confidence).toBe(0.92);
  });

  it('accepts hasConflict=false', () => {
    const result = validateResolution({
      hasConflict: false,
      confidence: 0.95,
    });
    expect(result.hasConflict).toBe(false);
    expect(result.archivedMemoryId).toBeUndefined();
  });

  it('returns no-conflict when archivedMemoryId missing despite hasConflict=true', () => {
    const result = validateResolution({
      hasConflict: true,
      archivedMemoryId: '',
      resolutionKind: 'contradiction',
      reason: 'X',
      confidence: 0.9,
    });
    expect(result.hasConflict).toBe(false);
  });

  it('returns no-conflict when resolutionKind invalid', () => {
    const result = validateResolution({
      hasConflict: true,
      archivedMemoryId: 'abc',
      resolutionKind: 'invalid_kind',
      reason: 'X',
      confidence: 0.9,
    });
    expect(result.hasConflict).toBe(false);
  });

  it('clamps confidence to 0-1', () => {
    const overshoot = validateResolution({
      hasConflict: false,
      confidence: 99,
    });
    expect(overshoot.confidence).toBe(1);

    const undershoot = validateResolution({
      hasConflict: false,
      confidence: -5,
    });
    expect(undershoot.confidence).toBe(0);
  });

  it('throws on non-object input', () => {
    expect(() => validateResolution(null)).toThrow();
    expect(() => validateResolution('string')).toThrow();
  });

  it('truncates reason to 500 chars', () => {
    const long = 'a'.repeat(1000);
    const result = validateResolution({
      hasConflict: true,
      archivedMemoryId: 'abc',
      resolutionKind: 'update',
      reason: long,
      confidence: 0.9,
    });
    expect(result.reason?.length).toBe(500);
  });
});

describe('shouldAutoArchive', () => {
  it(`returns true for confidence >= ${AUTO_ARCHIVE_THRESHOLD}`, () => {
    expect(shouldAutoArchive(0.85)).toBe(true);
    expect(shouldAutoArchive(1.0)).toBe(true);
  });

  it('returns false below threshold', () => {
    expect(shouldAutoArchive(0.84)).toBe(false);
    expect(shouldAutoArchive(0.5)).toBe(false);
  });
});
