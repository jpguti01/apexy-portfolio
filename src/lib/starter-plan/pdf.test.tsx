import { describe, expect, it } from 'vitest';
import { buildStarterPlan } from './engine';
import { renderStarterNutritionPdf, renderStarterWorkoutPdf } from './pdf';

const ONE_PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('starter plan PDFs', () => {
  it('renders branded nutrition and workout documents', async () => {
    const bundle = buildStarterPlan({
      patientName: 'Ana Souza',
      sex: 'female',
      birthDate: '1995-01-01',
      heightCm: 165,
      weightKg: 62,
      activityLevel: 'moderate',
      nutritionGoal: 'recomposition',
      restrictions: [],
      bodyFocusRegions: ['gluteos'],
      trainingLevel: 3,
      nutritionLevel: 2,
      trainingDaysPerWeek: 3,
      trainingEnvironment: 'gym',
    }, new Date('2026-06-01T12:00:00-03:00'));

    const [nutrition, workout] = await Promise.all([
      renderStarterNutritionPdf({ patientName: 'Ana Souza', bundle, logoUrl: ONE_PIXEL_PNG }),
      renderStarterWorkoutPdf({ patientName: 'Ana Souza', bundle, logoUrl: ONE_PIXEL_PNG }),
    ]);

    expect(nutrition.subarray(0, 4).toString()).toBe('%PDF');
    expect(workout.subarray(0, 4).toString()).toBe('%PDF');
    expect(nutrition.length).toBeGreaterThan(10_000);
    expect(workout.length).toBeGreaterThan(5_000);
  }, 30_000);
});
