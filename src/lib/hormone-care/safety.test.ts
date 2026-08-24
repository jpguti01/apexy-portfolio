import { describe, expect, it } from 'vitest';
import { evaluateHormoneSafety } from './safety';

const base = {
  energy: 4,
  mood: 4,
  recovery: 4,
  systolic_bp: 120,
  diastolic_bp: 80,
  symptoms: [],
} as const;

describe('evaluateHormoneSafety', () => {
  it('keeps an asymptomatic check-in stable', () => {
    expect(evaluateHormoneSafety({ ...base, symptoms: [] })).toEqual({ level: 'stable', reasons: [] });
  });

  it('classifies a hypertensive crisis range as emergency', () => {
    expect(evaluateHormoneSafety({ ...base, systolic_bp: 181, symptoms: [] })).toEqual({
      level: 'emergency',
      reasons: ['bp_emergency'],
    });
  });

  it('never lets a lower-priority finding hide an emergency symptom', () => {
    const result = evaluateHormoneSafety({
      ...base,
      energy: 1,
      mood: 2,
      symptoms: ['chest_pain', 'severe_headache'],
    });
    expect(result.level).toBe('emergency');
    expect(result.reasons).toContain('emergency_symptom');
    expect(result.reasons).toContain('urgent_symptom');
    expect(result.reasons).toContain('low_wellbeing');
  });

  it('marks repeated low wellbeing dimensions for attention', () => {
    expect(evaluateHormoneSafety({ ...base, energy: 2, recovery: 1, symptoms: [] }).level).toBe('attention');
  });
});
