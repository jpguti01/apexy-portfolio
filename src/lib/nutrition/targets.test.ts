import { describe, it, expect } from 'vitest';
import { computeTargets, type QuizData } from './targets';

const baseQuiz: QuizData = {
  sex: 'male',
  age: 30,
  height_cm: 180,
  weight_kg: 80,
  activity_level: 'moderate',
  somatotype: 'mesomorph',
  goal: 'maintenance',
};

describe('computeTargets', () => {
  it('calcula TMB masculino correto (Mifflin)', () => {
    const t = computeTargets(baseQuiz);
    expect(t.kcal).toBe(2759);
  });

  it('aplica déficit em cutting', () => {
    const t = computeTargets({ ...baseQuiz, goal: 'cutting' });
    expect(t.kcal).toBe(2259);
  });

  it('aplica superávit em bulking', () => {
    const t = computeTargets({ ...baseQuiz, goal: 'bulking' });
    expect(t.kcal).toBe(3059);
  });

  it('mantém calorias neutras em reeducação alimentar', () => {
    const t = computeTargets({ ...baseQuiz, goal: 'food_reeducation' });
    expect(t.kcal).toBe(2759);
  });

  it('ajusta proteína pra 2.2 g/kg em cutting', () => {
    const t = computeTargets({ ...baseQuiz, goal: 'cutting' });
    expect(t.protein_g).toBe(176);
  });

  it('ajusta proteína pra 2.0 g/kg em bulking', () => {
    const t = computeTargets({ ...baseQuiz, goal: 'bulking' });
    expect(t.protein_g).toBe(160);
  });

  it('não altera macronutrientes com base em somatotipo', () => {
    const ectomorph = computeTargets({ ...baseQuiz, somatotype: 'ectomorph' });
    const mesomorph = computeTargets({ ...baseQuiz, somatotype: 'mesomorph' });
    const endomorph = computeTargets({ ...baseQuiz, somatotype: 'endomorph' });

    expect(ectomorph.fat_g).toBe(80);
    expect(mesomorph.fat_g).toBe(80);
    expect(endomorph.fat_g).toBe(80);
    expect(ectomorph).toEqual(mesomorph);
    expect(endomorph).toEqual(mesomorph);
  });

  it('calcula corretamente pra mulher sedentária cutting', () => {
    const t = computeTargets({
      sex: 'female', age: 28, height_cm: 165, weight_kg: 60,
      activity_level: 'light', somatotype: 'ectomorph',
      goal: 'cutting',
    });
    expect(t.kcal).toBe(1329);
    expect(t.protein_g).toBe(132);
  });

  it('usa -78 pra sexo unspecified', () => {
    const tUnspec = computeTargets({ ...baseQuiz, sex: 'unspecified' });
    const tMale = computeTargets({ ...baseQuiz, sex: 'male' });
    const tFemale = computeTargets({ ...baseQuiz, sex: 'female' });
    expect(tUnspec.kcal).toBeLessThan(tMale.kcal);
    expect(tUnspec.kcal).toBeGreaterThan(tFemale.kcal);
  });

  it('carboidrato é o resto das calorias', () => {
    const t = computeTargets(baseQuiz);
    const reconstructed = t.protein_g * 4 + t.fat_g * 9 + t.carb_g * 4;
    expect(Math.abs(reconstructed - t.kcal)).toBeLessThan(10);
  });
});
