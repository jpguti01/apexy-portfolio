import { describe, it, expect } from 'vitest';
import { PlanResponseSchema } from './ai-schema';

const validResponse = {
  days: Array.from({ length: 7 }, (_, i) => ({
    day: i + 1,
    meals: [
      { type: 'cafe', time: '07:00', options: [
        { name: 'Aveia com banana', foods: [
          { name: 'Aveia', qty: '50g', kcal: 190, p: 7, c: 33, f: 4 },
        ]},
      ]},
      { type: 'lanche_manha', time: '10:00', options: [
        { name: 'Iogurte', foods: [
          { name: 'Iogurte natural', qty: '200g', kcal: 120, p: 10, c: 12, f: 4 },
        ]},
      ]},
      { type: 'almoco', time: '12:30', options: [
        { name: 'Frango + arroz', foods: [
          { name: 'Frango grelhado', qty: '150g', kcal: 250, p: 45, c: 0, f: 5 },
        ]},
      ]},
      { type: 'lanche_tarde', time: '16:00', options: [
        { name: 'Whey', foods: [
          { name: 'Whey protein', qty: '30g', kcal: 110, p: 24, c: 2, f: 1 },
        ]},
      ]},
      { type: 'jantar', time: '19:30', options: [
        { name: 'Omelete', foods: [
          { name: 'Ovos', qty: '3 unidades', kcal: 210, p: 18, c: 2, f: 15 },
        ]},
      ]},
    ],
  })),
  warnings: [],
};

describe('PlanResponseSchema', () => {
  it('valida resposta bem formada', () => {
    const result = PlanResponseSchema.safeParse(validResponse);
    expect(result.success).toBe(true);
  });

  it('rejeita se número de dias != 7', () => {
    const bad = { ...validResponse, days: validResponse.days.slice(0, 5) };
    expect(PlanResponseSchema.safeParse(bad).success).toBe(false);
  });

  it('rejeita meal_type inválido', () => {
    const bad = structuredClone(validResponse);
    (bad.days[0].meals[0] as any).type = 'ceia_noturna';
    expect(PlanResponseSchema.safeParse(bad).success).toBe(false);
  });

  it('rejeita food sem kcal', () => {
    const bad = structuredClone(validResponse);
    const foods = bad.days[0].meals[0].options[0].foods as any[];
    delete foods[0].kcal;
    expect(PlanResponseSchema.safeParse(bad).success).toBe(false);
  });

  it('rejeita kcal negativo', () => {
    const bad = structuredClone(validResponse);
    bad.days[0].meals[0].options[0].foods[0].kcal = -50;
    expect(PlanResponseSchema.safeParse(bad).success).toBe(false);
  });

  it('rejeita time mal formatado', () => {
    const bad = structuredClone(validResponse);
    bad.days[0].meals[0].time = '7h';
    expect(PlanResponseSchema.safeParse(bad).success).toBe(false);
  });

  it('aceita warnings como array opcional', () => {
    const withWarn = { ...validResponse, warnings: ['restrição impossível de respeitar 100%'] };
    expect(PlanResponseSchema.safeParse(withWarn).success).toBe(true);
  });
});
