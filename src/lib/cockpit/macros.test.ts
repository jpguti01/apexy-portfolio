// src/lib/cockpit/macros.test.ts
import { describe, it, expect } from 'vitest';
import { aggregatePlanMacros, type MealLite } from './macros';

const meal = (foods: Array<{ kcal: number; protein_g: number; carbs_g: number; fat_g: number }>): MealLite => ({
  id: 'm', meal_type: 'breakfast', time: '08:00:00',
  foods_json: JSON.stringify(foods),
});

describe('aggregatePlanMacros', () => {
  it('returns zeros for empty plan', () => {
    expect(aggregatePlanMacros([])).toEqual({ kcal: 0, prot_g: 0, carb_g: 0, fat_g: 0 });
  });

  it('sums macros across meals', () => {
    const meals: MealLite[] = [
      meal([{ kcal: 300, protein_g: 25, carbs_g: 40, fat_g: 5 }]),
      meal([
        { kcal: 500, protein_g: 30, carbs_g: 60, fat_g: 15 },
        { kcal: 200, protein_g: 20, carbs_g: 10, fat_g: 8 },
      ]),
    ];
    expect(aggregatePlanMacros(meals)).toEqual({
      kcal: 1000, prot_g: 75, carb_g: 110, fat_g: 28,
    });
  });

  it('handles malformed foods_json gracefully', () => {
    const meals: MealLite[] = [{ id: 'x', meal_type: 'lunch', time: null, foods_json: 'not json' }];
    expect(aggregatePlanMacros(meals)).toEqual({ kcal: 0, prot_g: 0, carb_g: 0, fat_g: 0 });
  });

  it('treats missing fields as 0', () => {
    const meals: MealLite[] = [meal([{ kcal: 300 } as any])];
    expect(aggregatePlanMacros(meals)).toEqual({ kcal: 300, prot_g: 0, carb_g: 0, fat_g: 0 });
  });

  it('handles pre-parsed array (Supabase jsonb default)', () => {
    const meals: MealLite[] = [
      {
        id: 'm', meal_type: 'breakfast', time: '08:00:00',
        // Note: not stringified — array directly, como Supabase retorna
        foods_json: [
          { kcal: 400, protein_g: 30, carbs_g: 50, fat_g: 10 },
          { kcal: 200, protein_g: 15, carbs_g: 25, fat_g: 5 },
        ],
      },
    ];
    expect(aggregatePlanMacros(meals)).toEqual({
      kcal: 600, prot_g: 45, carb_g: 75, fat_g: 15,
    });
  });

  it('returns zeros if foods_json is null', () => {
    const meals: MealLite[] = [
      { id: 'm', meal_type: 'lunch', time: null, foods_json: null },
    ];
    expect(aggregatePlanMacros(meals)).toEqual({ kcal: 0, prot_g: 0, carb_g: 0, fat_g: 0 });
  });
});
