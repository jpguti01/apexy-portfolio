import { describe, it, expect } from 'vitest';
import { applyTransition } from '../transitions';

describe('applyTransition', () => {
  it('upgrade always (bronze → silver)', () => {
    const r = applyTransition({ currentTier: 'bronze', candidateTier: 'silver', currentFailStreak: 0 });
    expect(r.newTier).toBe('silver');
    expect(r.changed).toBe(true);
    expect(r.newFailStreak).toBe(0);
    expect(r.reason).toBe('auto:upgrade');
  });

  it('upgrade resets fail streak', () => {
    const r = applyTransition({ currentTier: 'silver', candidateTier: 'gold', currentFailStreak: 2 });
    expect(r.newTier).toBe('gold');
    expect(r.newFailStreak).toBe(0);
  });

  it('bronze never downgrades', () => {
    const r = applyTransition({ currentTier: 'bronze', candidateTier: 'unranked', currentFailStreak: 99 });
    expect(r.newTier).toBe('bronze');
    expect(r.changed).toBe(false);
    expect(r.newFailStreak).toBe(0);
    expect(r.reason).toBe('auto:stable');
  });

  it('silver never downgrades', () => {
    const r = applyTransition({ currentTier: 'silver', candidateTier: 'bronze', currentFailStreak: 99 });
    expect(r.newTier).toBe('silver');
    expect(r.changed).toBe(false);
    expect(r.newFailStreak).toBe(0);
  });

  it('gold candidate < gold increments streak (no change yet)', () => {
    const r = applyTransition({ currentTier: 'gold', candidateTier: 'silver', currentFailStreak: 0 });
    expect(r.newTier).toBe('gold');
    expect(r.changed).toBe(false);
    expect(r.newFailStreak).toBe(1);
    expect(r.reason).toBe('auto:streak-incremented');
  });

  it('gold streak reaches 3 triggers downgrade to silver', () => {
    const r = applyTransition({ currentTier: 'gold', candidateTier: 'silver', currentFailStreak: 2 });
    expect(r.newTier).toBe('silver');
    expect(r.changed).toBe(true);
    expect(r.newFailStreak).toBe(0);
    expect(r.reason).toBe('auto:downgrade');
  });

  it('gold streak reaches 3 with bronze candidate still goes to silver only (never skip)', () => {
    const r = applyTransition({ currentTier: 'gold', candidateTier: 'bronze', currentFailStreak: 2 });
    expect(r.newTier).toBe('silver');
    expect(r.changed).toBe(true);
  });

  it('gold streak reaches 3 with unranked candidate still goes to silver only', () => {
    const r = applyTransition({ currentTier: 'gold', candidateTier: 'unranked', currentFailStreak: 2 });
    expect(r.newTier).toBe('silver');
    expect(r.changed).toBe(true);
  });

  it('gold candidate still gold resets streak', () => {
    const r = applyTransition({ currentTier: 'gold', candidateTier: 'gold', currentFailStreak: 1 });
    expect(r.newTier).toBe('gold');
    expect(r.changed).toBe(false);
    expect(r.newFailStreak).toBe(0);
    expect(r.reason).toBe('auto:stable');
  });

  it('unranked → bronze upgrade', () => {
    const r = applyTransition({ currentTier: 'unranked', candidateTier: 'bronze', currentFailStreak: 0 });
    expect(r.newTier).toBe('bronze');
    expect(r.changed).toBe(true);
    expect(r.reason).toBe('auto:upgrade');
  });

  it('unranked stays unranked when candidate is unranked', () => {
    const r = applyTransition({ currentTier: 'unranked', candidateTier: 'unranked', currentFailStreak: 0 });
    expect(r.newTier).toBe('unranked');
    expect(r.changed).toBe(false);
  });
});
