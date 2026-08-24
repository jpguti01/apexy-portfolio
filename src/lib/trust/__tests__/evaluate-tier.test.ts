import { describe, it, expect } from 'vitest';
import { evaluateTier } from '../evaluate-tier';
import type { DoctorInputs } from '../types';

const baseInputs: DoctorInputs = {
  has_validated_council: false,
  has_cpf: false,
  has_published_profile: false,
  tutorial_completed_at: null,
  essential_tutorials_watched: 0,
  confirmed_appointments: 0,
  reviews_count: 0,
  reviews_avg: 0,
  active_slots_count: 0,
  has_payout_configured: false,
  avg_response_time_hours_30d: null,
  cancellation_rate_90d: 0,
  has_published_portfolio: false,
};

const bronzeReady: DoctorInputs = {
  ...baseInputs,
  has_validated_council: true,
  has_cpf: true,
  has_published_profile: true,
  tutorial_completed_at: new Date('2026-01-01'),
  essential_tutorials_watched: 3,
};

const silverReady: DoctorInputs = {
  ...bronzeReady,
  confirmed_appointments: 5,
  reviews_count: 3,
  reviews_avg: 4.2,
  active_slots_count: 10,
  has_payout_configured: true,
  avg_response_time_hours_30d: 30,
};

const goldReady: DoctorInputs = {
  ...silverReady,
  confirmed_appointments: 30,
  reviews_count: 10,
  reviews_avg: 4.8,
  cancellation_rate_90d: 0.02,
  avg_response_time_hours_30d: 18,
  has_published_portfolio: true,
};

describe('evaluateTier', () => {
  it('returns unranked when nothing is set', () => {
    const r = evaluateTier(baseInputs, { tutorialsRequiredForBronze: true });
    expect(r.tier).toBe('unranked');
    expect(r.snapshot.bronze.passed).toBe(false);
  });

  it('returns bronze when all bronze criteria met', () => {
    const r = evaluateTier(bronzeReady, { tutorialsRequiredForBronze: true });
    expect(r.tier).toBe('bronze');
    expect(r.snapshot.bronze.passed).toBe(true);
    expect(r.snapshot.silver.passed).toBe(false);
  });

  it('returns silver when bronze + silver criteria met', () => {
    const r = evaluateTier(silverReady, { tutorialsRequiredForBronze: true });
    expect(r.tier).toBe('silver');
    expect(r.snapshot.silver.passed).toBe(true);
    expect(r.snapshot.gold.passed).toBe(false);
  });

  it('returns gold when all criteria met', () => {
    const r = evaluateTier(goldReady, { tutorialsRequiredForBronze: true });
    expect(r.tier).toBe('gold');
    expect(r.snapshot.gold.passed).toBe(true);
  });

  it('flag false bypasses essential tutorials criterion', () => {
    const noTutorials = { ...bronzeReady, essential_tutorials_watched: 0 };
    const r = evaluateTier(noTutorials, { tutorialsRequiredForBronze: false });
    expect(r.tier).toBe('bronze');
    expect(r.snapshot.bronze.checks.essential_tutorials_watched).toBe(true);
  });

  it('flag true requires 3 essential tutorials watched', () => {
    const noTutorials = { ...bronzeReady, essential_tutorials_watched: 2 };
    const r = evaluateTier(noTutorials, { tutorialsRequiredForBronze: true });
    expect(r.tier).toBe('unranked');
    expect(r.snapshot.bronze.checks.essential_tutorials_watched).toBe(false);
  });

  it('avg_response_time_hours_30d null is treated as PASS for silver (M9.1 deferred)', () => {
    const r = evaluateTier(
      { ...silverReady, avg_response_time_hours_30d: null },
      { tutorialsRequiredForBronze: true }
    );
    expect(r.tier).toBe('silver');
    expect(r.snapshot.silver.checks.response_time_48h).toBe(true);
  });

  it('missingForNext returns empty when at gold', () => {
    const r = evaluateTier(goldReady, { tutorialsRequiredForBronze: true });
    expect(r.missingForNext).toHaveLength(0);
  });

  it('missingForNext at silver lists only gold-missing items', () => {
    const r = evaluateTier(silverReady, { tutorialsRequiredForBronze: true });
    const keys = r.missingForNext.map((m) => m.key);
    expect(keys).toContain('confirmed_appointments_30');
    expect(keys).toContain('has_published_portfolio');
    expect(keys).not.toContain('has_validated_council');
  });

  it('reviews_avg threshold is strict (4.0 passes, 3.99 fails)', () => {
    const onTheLine = { ...silverReady, reviews_avg: 4.0 };
    expect(evaluateTier(onTheLine, { tutorialsRequiredForBronze: true }).tier).toBe('silver');
    const justBelow = { ...silverReady, reviews_avg: 3.99 };
    expect(evaluateTier(justBelow, { tutorialsRequiredForBronze: true }).tier).toBe('bronze');
  });
});
