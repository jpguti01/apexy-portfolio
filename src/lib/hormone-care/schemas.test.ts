import { describe, expect, it } from 'vitest';
import { HormoneCareActionSchema } from './schemas';

describe('HormoneCareActionSchema', () => {
  it('requires explicit consent when activating care', () => {
    const result = HormoneCareActionSchema.safeParse({
      action: 'upsert_profile',
      pathway: 'trt_prescribed',
      medicalSupervision: true,
      fertilityGoal: 'future',
      sportsContext: 'non_athlete',
      competitiveAthlete: false,
      consentAccepted: false,
    });
    expect(result.success).toBe(false);
  });

  it('accepts a no-use profile for competitive bodybuilding', () => {
    const result = HormoneCareActionSchema.safeParse({
      action: 'upsert_profile',
      pathway: 'no_hormone_use',
      medicalSupervision: false,
      fertilityGoal: 'unsure',
      sportsContext: 'bodybuilding_competitive',
      competitiveAthlete: true,
      consentAccepted: true,
    });
    expect(result.success).toBe(true);
  });

  it('rejects an empty check-in', () => {
    const result = HormoneCareActionSchema.safeParse({
      action: 'upsert_checkin',
      date: '2026-06-29',
      symptoms: [],
    });
    expect(result.success).toBe(false);
  });

  it('accepts declared therapy data without treating it as a prescription', () => {
    const result = HormoneCareActionSchema.safeParse({
      action: 'add_therapy',
      name: 'Testosterone',
      category: 'testosterone',
      route: 'injectable',
      doseValue: 100,
      doseUnit: 'mg',
      medicallyPrescribed: false,
    });
    expect(result.success).toBe(true);
  });
});
