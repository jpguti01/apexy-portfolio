import type { PlanResponse, MealT, FoodItemT } from './ai-schema';

interface FallbackInput {
  kcal: number;
  protein_g: number;
  fat_g: number;
  carb_g: number;
  restrictions: string[];
}

const POOL = {
  protein_animal: [
    { name: 'Frango grelhado', qty: '150g', kcal: 250, p: 45, c: 0, f: 5 },
    { name: 'Ovos', qty: '2 unidades', kcal: 140, p: 12, c: 1, f: 10 },
    { name: 'Patinho moído', qty: '120g', kcal: 220, p: 30, c: 0, f: 10 },
  ],
  protein_fish: [
    { name: 'Tilápia grelhada', qty: '150g', kcal: 180, p: 35, c: 0, f: 3 },
    { name: 'Salmão grelhado', qty: '130g', kcal: 280, p: 30, c: 0, f: 18 },
  ],
  protein_dairy: [
    { name: 'Iogurte natural desnatado', qty: '200g', kcal: 120, p: 10, c: 12, f: 4 },
    { name: 'Whey protein', qty: '30g', kcal: 110, p: 24, c: 2, f: 1 },
    { name: 'Queijo cottage', qty: '80g', kcal: 90, p: 12, c: 3, f: 3 },
  ],
  protein_veg: [
    { name: 'Feijão preto cozido', qty: '150g', kcal: 200, p: 12, c: 35, f: 1 },
    { name: 'Lentilha cozida', qty: '150g', kcal: 170, p: 13, c: 28, f: 0 },
    { name: 'Grão de bico cozido', qty: '150g', kcal: 205, p: 13, c: 30, f: 3 },
    { name: 'Tofu', qty: '100g', kcal: 145, p: 15, c: 3, f: 9 },
  ],
  carb_gluten: [
    { name: 'Aveia em flocos', qty: '50g', kcal: 190, p: 7, c: 33, f: 4 },
    { name: 'Pão integral', qty: '2 fatias', kcal: 160, p: 6, c: 28, f: 2 },
  ],
  carb_free: [
    { name: 'Arroz integral', qty: '100g cozido', kcal: 130, p: 3, c: 28, f: 1 },
    { name: 'Batata-doce', qty: '150g', kcal: 130, p: 2, c: 30, f: 0 },
    { name: 'Mandioca', qty: '150g', kcal: 200, p: 2, c: 48, f: 0 },
    { name: 'Banana', qty: '1 unidade', kcal: 105, p: 1, c: 27, f: 0 },
  ],
  fat: [
    { name: 'Azeite de oliva', qty: '10ml', kcal: 90, p: 0, c: 0, f: 10 },
    { name: 'Abacate', qty: '80g', kcal: 130, p: 2, c: 7, f: 12 },
    { name: 'Castanha do pará', qty: '20g', kcal: 130, p: 3, c: 2, f: 13 },
  ],
  veg: [
    { name: 'Salada verde', qty: '100g', kcal: 20, p: 2, c: 3, f: 0 },
    { name: 'Brócolis', qty: '100g', kcal: 35, p: 3, c: 7, f: 0 },
  ],
};

function filterPool(restrictions: string[]) {
  const r = new Set(restrictions);
  const proteinSources: FoodItemT[] = [];
  if (!r.has('vegetariano') && !r.has('vegano')) proteinSources.push(...POOL.protein_animal);
  if (!r.has('vegetariano') && !r.has('vegano') && !r.has('sem_frutos_do_mar')) proteinSources.push(...POOL.protein_fish);
  if (!r.has('vegano') && !r.has('sem_lactose')) proteinSources.push(...POOL.protein_dairy);
  proteinSources.push(...POOL.protein_veg);

  const carbSources = [...POOL.carb_free];
  if (!r.has('sem_gluten')) carbSources.push(...POOL.carb_gluten);

  return { proteinSources, carbSources, fats: POOL.fat, veggies: POOL.veg };
}

function pick<T>(arr: T[], idx: number): T {
  return arr[idx % arr.length];
}

export function buildFallbackPlan(input: FallbackInput): PlanResponse {
  const pool = filterPool(input.restrictions);
  const warnings: string[] = [];

  // Threshold < 5: fires when only plant-based proteins remain (vegano = 4 sources)
  // or when even fewer options are available due to multiple restrictions.
  if (pool.proteinSources.length < 5) {
    warnings.push('Poucas opções de proteína disponíveis dadas suas restrições. Considere consultar um nutricionista para plano completo.');
  }

  const days = Array.from({ length: 7 }, (_, d) => {
    const makeMeal = (type: MealT['type'], time: string, pIdx: number, cIdx: number): MealT => ({
      type,
      time,
      options: [
        {
          name: `Opção balanceada`,
          foods: [
            pick(pool.proteinSources, pIdx + d),
            pick(pool.carbSources, cIdx + d),
            pick(pool.fats, d),
          ],
        },
        {
          name: `Opção alternativa`,
          foods: [
            pick(pool.proteinSources, pIdx + d + 1),
            pick(pool.carbSources, cIdx + d + 1),
            pick(pool.veggies, d),
          ],
        },
      ],
    });

    return {
      day: d + 1,
      meals: [
        makeMeal('cafe', '07:00', 0, 0),
        makeMeal('lanche_manha', '10:00', 1, 1),
        makeMeal('almoco', '12:30', 2, 0),
        makeMeal('lanche_tarde', '16:00', 0, 1),
        makeMeal('jantar', '19:30', 1, 0),
      ],
    };
  });

  return { days, warnings };
}
