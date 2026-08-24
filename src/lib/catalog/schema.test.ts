import { describe, it, expect } from 'vitest';
import {
  PublishRecipeSchema,
  PublishWorkoutSchema,
  InteractActionSchema,
  SearchParamsSchema,
  type PublishRecipeInput,
  type PublishWorkoutInput,
} from './schema';

describe('PublishRecipeSchema', () => {
  const valid: PublishRecipeInput = {
    title: 'Atum bowl',
    description: 'Fácil, 20 min',
    cover_url: 'https://supabase.storage/foo.jpg',
    meal_type: 'jantar',
    prep_min: 20,
    servings: 1,
    macros: { kcal: 500, protein_g: 40, carb_g: 45, fat_g: 15 },
    diet_flags: ['low-carb'],
    ingredients: [
      { food_name: 'Atum em lata', amount: '1 lata' },
      { food_name: 'Arroz integral', amount: '100g cozido' },
    ],
    steps: [{ text: 'Abra a lata de atum.' }, { text: 'Misture com o arroz.' }],
    tag_slugs: ['jantar', 'proteico'],
  };

  it('accepts a valid payload', () => {
    expect(PublishRecipeSchema.parse(valid)).toMatchObject({ title: 'Atum bowl' });
  });

  it('rejects title < 3', () => {
    expect(() => PublishRecipeSchema.parse({ ...valid, title: 'ab' })).toThrow();
  });

  it('rejects ingredients empty', () => {
    expect(() => PublishRecipeSchema.parse({ ...valid, ingredients: [] })).toThrow();
  });

  it('rejects steps > 20', () => {
    const steps = Array.from({ length: 21 }, () => ({ text: 'x' }));
    expect(() => PublishRecipeSchema.parse({ ...valid, steps })).toThrow();
  });

  it('rejects ingredients > 30', () => {
    const ingredients = Array.from({ length: 31 }, (_, i) => ({
      food_name: 'x' + i,
      amount: '1',
    }));
    expect(() => PublishRecipeSchema.parse({ ...valid, ingredients })).toThrow();
  });

  it('normalizes diet_flags to lowercase', () => {
    const parsed = PublishRecipeSchema.parse({
      ...valid,
      diet_flags: ['Low-Carb', 'KETO'],
    });
    expect(parsed.diet_flags).toEqual(['low-carb', 'keto']);
  });
});

describe('PublishWorkoutSchema', () => {
  const valid: PublishWorkoutInput = {
    title: 'Peito hipertrofia',
    description: 'Volume médio',
    cover_url: 'https://cdn/x.jpg',
    duration_min: 45,
    muscle_groups: ['peito', 'triceps'],
    difficulty: 'intermediario',
    equipment: 'academia_completa',
    exercises: [
      { name: 'Supino reto', sets: 4, reps: '8-10', rest_s: 90 },
      { name: 'Supino inclinado', sets: 3, reps: '10-12', rest_s: 60 },
    ],
    tag_slugs: ['peito'],
  };

  it('accepts valid', () => {
    expect(PublishWorkoutSchema.parse(valid)).toMatchObject({ title: 'Peito hipertrofia' });
  });

  it('rejects exercises empty', () => {
    expect(() => PublishWorkoutSchema.parse({ ...valid, exercises: [] })).toThrow();
  });

  it('rejects muscle_groups empty', () => {
    expect(() => PublishWorkoutSchema.parse({ ...valid, muscle_groups: [] })).toThrow();
  });
});

describe('InteractActionSchema', () => {
  it('accepts like/unlike/save/unsave/add_to_plan/share', () => {
    for (const action of ['like', 'unlike', 'save', 'unsave', 'add_to_plan', 'share'] as const) {
      expect(
        InteractActionSchema.parse({
          content_id: '11111111-1111-4111-8111-111111111111',
          action,
        })
      ).toBeDefined();
    }
  });
  it('requires uuid content_id', () => {
    expect(() => InteractActionSchema.parse({ content_id: 'x', action: 'like' })).toThrow();
  });
});

describe('SearchParamsSchema', () => {
  it('accepts empty q with kind filter', () => {
    expect(SearchParamsSchema.parse({ kind: 'recipe' })).toMatchObject({ kind: 'recipe' });
  });
  it('applies limit default when missing', () => {
    expect(SearchParamsSchema.parse({ q: 'x' }).limit).toBe(20);
  });
  it('caps limit at 50 via max', () => {
    expect(() => SearchParamsSchema.parse({ q: 'x', limit: 999 })).toThrow();
  });
});
