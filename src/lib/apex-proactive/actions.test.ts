// src/lib/apex-proactive/actions.test.ts
import { describe, it, expect } from 'vitest';
import { canApplyAutonomous, computeUndoDeadline } from './actions';

describe('actions', () => {
  it('Free nao pode aplicar autonomo', () => {
    expect(canApplyAutonomous('free', { autonomousLast24h: 0 })).toBe(false);
  });
  it('Pro pode se abaixo do cap diario', () => {
    expect(canApplyAutonomous('pro', { autonomousLast24h: 0 })).toBe(true);
  });
  it('Pro NAO pode se ja bateu cap diario', () => {
    expect(canApplyAutonomous('pro', { autonomousLast24h: 1 })).toBe(false);
  });
  it('Master pode com cap=0 e nao com cap=1', () => {
    expect(canApplyAutonomous('master', { autonomousLast24h: 0 })).toBe(true);
    expect(canApplyAutonomous('master', { autonomousLast24h: 1 })).toBe(false);
  });
  it('undo deadline e 24h depois de applied', () => {
    const applied = new Date('2026-04-24T10:00:00Z');
    const deadline = computeUndoDeadline(applied);
    expect(deadline.toISOString()).toBe('2026-04-25T10:00:00.000Z');
  });
});
