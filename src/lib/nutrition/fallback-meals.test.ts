import { describe, it, expect } from 'vitest';
import { buildFallbackPlan } from './fallback-meals';
import { PlanResponseSchema } from './ai-schema';

describe('buildFallbackPlan', () => {
  it('gera plano válido sem restrições', () => {
    const plan = buildFallbackPlan({
      kcal: 2500, protein_g: 160, fat_g: 80, carb_g: 280,
      restrictions: [],
    });
    expect(PlanResponseSchema.safeParse(plan).success).toBe(true);
    expect(plan.days.length).toBe(7);
  });

  it('gera plano vegetariano sem carnes', () => {
    const plan = buildFallbackPlan({
      kcal: 2000, protein_g: 120, fat_g: 60, carb_g: 240,
      restrictions: ['vegetariano'],
    });
    expect(PlanResponseSchema.safeParse(plan).success).toBe(true);
    const allFoods = plan.days.flatMap((d) => d.meals.flatMap((m) => m.options.flatMap((o) => o.foods)));
    const hasMeat = allFoods.some((f) => /frango|carne|peixe|bovina|suína/i.test(f.name));
    expect(hasMeat).toBe(false);
  });

  it('gera plano sem lactose', () => {
    const plan = buildFallbackPlan({
      kcal: 2200, protein_g: 140, fat_g: 70, carb_g: 260,
      restrictions: ['sem_lactose'],
    });
    expect(PlanResponseSchema.safeParse(plan).success).toBe(true);
    const allFoods = plan.days.flatMap((d) => d.meals.flatMap((m) => m.options.flatMap((o) => o.foods)));
    const hasDairy = allFoods.some((f) => /leite|iogurte|queijo|whey/i.test(f.name));
    expect(hasDairy).toBe(false);
  });

  it('adiciona warning quando restrição extrema', () => {
    const plan = buildFallbackPlan({
      kcal: 2500, protein_g: 160, fat_g: 80, carb_g: 280,
      restrictions: ['vegano', 'sem_gluten', 'sem_frutos_do_mar'],
    });
    expect(plan.warnings.length).toBeGreaterThan(0);
  });
});
