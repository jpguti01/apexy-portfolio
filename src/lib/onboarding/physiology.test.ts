import { describe, expect, it } from 'vitest';
import {
  ageFromBirthDate,
  calculatePhysiology,
  defaultBirthDate,
} from './physiology';

const today = new Date(2026, 6, 28);

describe('physiology calculations', () => {
  it('calculates age without rounding up before the birthday', () => {
    expect(ageFromBirthDate('1996-07-29', today)).toBe(29);
    expect(ageFromBirthDate('1996-07-28', today)).toBe(30);
  });

  it('rejects impossible dates and future dates', () => {
    expect(ageFromBirthDate('2026-02-31', today)).toBeNull();
    expect(ageFromBirthDate('2030-01-01', today)).toBeNull();
  });

  it('creates a stable default birth date', () => {
    expect(defaultBirthDate(30, today)).toBe('1996-07-28');
  });

  it('uses Mifflin-St Jeor for the basal metabolic estimate', () => {
    const male = calculatePhysiology({
      sex: 'M',
      birthDate: '1996-07-28',
      heightCm: 180,
      weightKg: 80,
      today,
    });
    const female = calculatePhysiology({
      sex: 'F',
      birthDate: '1996-07-28',
      heightCm: 180,
      weightKg: 80,
      today,
    });

    expect(male.bmrKcal).toBe(1780);
    expect(female.bmrKcal).toBe(1614);
  });

  it('calculates BMI and a bounded meter position', () => {
    const result = calculatePhysiology({
      sex: 'M',
      birthDate: '1996-07-28',
      heightCm: 180,
      weightKg: 80,
      today,
    });

    expect(result.bmi).toBe(24.7);
    expect(result.bmiLabel).toBe('Faixa de referência');
    expect(result.bmiPosition).toBeGreaterThan(0);
    expect(result.bmiPosition).toBeLessThanOrEqual(100);
  });
});
