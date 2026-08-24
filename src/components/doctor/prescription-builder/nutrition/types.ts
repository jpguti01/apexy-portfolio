// src/components/doctor/prescription-builder/nutrition/types.ts
//
// Modelo de Food no builder: além dos macros "atuais" (que mudam quando o doctor
// altera a quantidade), guardamos uma foto imutável da library no momento do pick.
// Isso permite recalcular automaticamente os macros quando o weight muda
// (ex: 50g de paçoca = metade dos macros base de 100g).

export type Food = {
  _id: string;
  name: string;

  /** Quantidade exibida (ex: 1, 100, 50). String pra permitir edição livre. */
  qty: string;
  unit: string;
  /** Peso em g atual (recalcula macros quando muda). */
  weight: string;

  /** Macros atuais — recalculados via `recalcFromWeight` quando weight muda. */
  protein: string;
  fat: string;
  carbs: string;
  calories: string;

  /**
   * Snapshot da library no momento do pick — imutável.
   * Fonte de verdade pro auto-recálculo proporcional.
   * Quando = 0/null/empty, o food foi adicionado livremente (sem library) e
   * macros não auto-recalculam.
   */
  baseWeight: string;
  baseProtein: string;
  baseFat: string;
  baseCarbs: string;
  baseCalories: string;

  /** Display extras vindos da library (não persistidos no foods_json hoje, mas snapshot pra UX). */
  imageUrl: string | null;
  brand: string | null;
  category: string | null;
  baseFiber: string;
  baseSodium: string;

  expanded: boolean;
  sourcedFromLibrary: boolean;
};

export const uid = () => Math.random().toString(36).slice(2, 9);

export function newFood(initial: Partial<Food> = {}): Food {
  return {
    _id: uid(),
    name: "",
    qty: "1",
    unit: "Unidade(s)",
    weight: "",
    protein: "",
    fat: "",
    carbs: "",
    calories: "",
    baseWeight: "",
    baseProtein: "",
    baseFat: "",
    baseCarbs: "",
    baseCalories: "",
    imageUrl: null,
    brand: null,
    category: null,
    baseFiber: "",
    baseSodium: "",
    expanded: !initial.sourcedFromLibrary,
    sourcedFromLibrary: false,
    ...initial,
  };
}

export const LIB_UNIT_TO_UI: Record<string, string> = {
  g: "Grama(s)", ml: "Mililitro(s)", unidade: "Unidade(s)",
  colher: "Colher(es) de sopa", copo: "Copo(s) médio(s)",
  fatia: "Fatia(s)", xicara: "Xícara(s)", "xícara": "Xícara(s)",
};

export function mapLibraryUnit(u: string | null | undefined): string {
  if (!u) return "Unidade(s)";
  return LIB_UNIT_TO_UI[u.toLowerCase()] ?? "Unidade(s)";
}

/**
 * Recalcula macros proporcionalmente baseado em (newWeight / baseWeight).
 * Ex: baseWeight=100, baseProtein=20 → newWeight=50 → protein=10.
 * Quando baseWeight é 0/empty (food adicionado livremente), retorna o food
 * sem alterar macros (mantém valores manuais que o doctor digitou).
 *
 * Round: macros 1 casa decimal, calories inteiro.
 */
export function recalcFromWeight(food: Food, newWeight: number | string): Food {
  const w = typeof newWeight === "number" ? newWeight : Number(newWeight);
  const baseW = Number(food.baseWeight) || 0;
  if (baseW <= 0 || !Number.isFinite(w) || w < 0) {
    return { ...food, weight: String(newWeight) };
  }
  const ratio = w / baseW;
  const r1 = (n: number) => (Math.round(n * 10) / 10).toString();
  return {
    ...food,
    weight: String(newWeight),
    protein: r1(Number(food.baseProtein) * ratio),
    fat: r1(Number(food.baseFat) * ratio),
    carbs: r1(Number(food.baseCarbs) * ratio),
    calories: Math.round(Number(food.baseCalories) * ratio).toString(),
  };
}
