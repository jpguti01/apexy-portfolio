// src/components/doctor/prescription-builder/nutrition/catalogs.ts
export const NUTRITION_TITLE_TEMPLATES = [
  "Low Carb",
  "Hiperproteica",
  "Mediterrânea",
  "Cetogênica",
  "Manutenção",
  "Cutting",
  "Bulking",
  "Pré-treino",
  "Pós-cirúrgica",
] as const;

export const MEAL_TYPES = [
  "Café da manhã",
  "Lanche da manhã",
  "Almoço",
  "Lanche da tarde",
  "Jantar",
  "Ceia",
] as const;

export const UNITS = [
  "Unidade(s)",
  "Fatia(s)",
  "Copo(s) médio(s)",
  "Colher(es) de sopa",
  "Colher(es) de chá",
  "Porção",
  "Grama(s)",
  "Mililitro(s)",
  "Xícara(s)",
  "Concha(s)",
  "Pires",
  "Sachê(s)",
] as const;

export type NutritionTitleTemplate = (typeof NUTRITION_TITLE_TEMPLATES)[number];
export type MealType = (typeof MEAL_TYPES)[number];
export type Unit = (typeof UNITS)[number];
