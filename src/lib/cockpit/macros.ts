// src/lib/cockpit/macros.ts
/**
 * Soma macros de um plano nutricional ativo a partir de nutrition_plan_meals.
 * Hoje só "target" — não há food-logging real (sub-spec futura).
 */

export type MealLite = {
  id: string;
  meal_type: string;
  time: string | null;
  /**
   * Pode vir como string (legado / serializado manualmente) OU
   * como array já parseado (default do Supabase pra colunas jsonb).
   * O helper tolera ambos.
   */
  foods_json: unknown;
};

export type MacroTotals = {
  kcal: number;
  prot_g: number;
  carb_g: number;
  fat_g: number;
};

export function aggregatePlanMacros(meals: MealLite[]): MacroTotals {
  const totals: MacroTotals = { kcal: 0, prot_g: 0, carb_g: 0, fat_g: 0 };
  for (const meal of meals) {
    const foods = parseFoods(meal.foods_json);
    if (!foods) continue;
    for (const food of foods) {
      if (typeof food !== 'object' || food === null) continue;
      const f = food as Record<string, unknown>;
      totals.kcal += typeof f.kcal === 'number' ? f.kcal : 0;
      totals.prot_g += typeof f.protein_g === 'number' ? f.protein_g : 0;
      totals.carb_g += typeof f.carbs_g === 'number' ? f.carbs_g : 0;
      totals.fat_g += typeof f.fat_g === 'number' ? f.fat_g : 0;
    }
  }
  return totals;
}

function parseFoods(input: unknown): unknown[] | null {
  if (input == null) return null;
  if (Array.isArray(input)) return input;
  if (typeof input === 'string') {
    try {
      const parsed = JSON.parse(input);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}
