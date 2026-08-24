export type Sex = 'male' | 'female' | 'unspecified';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'intense' | 'athlete';
export type Somatotype = 'ectomorph' | 'mesomorph' | 'endomorph';
export type NutritionGoal = 'cutting' | 'bulking' | 'maintenance' | 'recomposition' | 'food_reeducation';

export interface QuizData {
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: ActivityLevel;
  somatotype: Somatotype;
  goal: NutritionGoal;
}

export interface Targets {
  bmr: number;
  get: number;
  kcal: number;
  protein_g: number;
  fat_g: number;
  carb_g: number;
  activity_factor: number;
}

const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  intense: 1.725,
  athlete: 1.9,
};

const GOAL_ADJUSTMENTS: Record<NutritionGoal, number> = {
  cutting: -500,
  bulking: 300,
  maintenance: 0,
  recomposition: -200,
  food_reeducation: 0,
};

const SEX_CONSTANT: Record<Sex, number> = {
  male: 5,
  female: -161,
  unspecified: -78,
};

export function computeTargets(quiz: QuizData): Targets {
  const bmrBase = 10 * quiz.weight_kg + 6.25 * quiz.height_cm - 5 * quiz.age;
  const bmr = Math.round(bmrBase + SEX_CONSTANT[quiz.sex]);

  const activity_factor = ACTIVITY_FACTORS[quiz.activity_level];
  const get = Math.round(bmr * activity_factor);
  const kcal = Math.round(get + GOAL_ADJUSTMENTS[quiz.goal]);

  const proteinPerKg = quiz.goal === 'bulking' ? 2.0 : 2.2;
  // `somatotype` permanece no contrato para compatibilidade com cadastros
  // antigos, mas não é uma base validada para definir macronutrientes.
  const fatPerKg = 1.0;

  const protein_g = Math.round(quiz.weight_kg * proteinPerKg);
  const fat_g = Math.round(quiz.weight_kg * fatPerKg);
  const carb_g = Math.max(
    0,
    Math.round((kcal - protein_g * 4 - fat_g * 9) / 4)
  );

  return { bmr, get, kcal, protein_g, fat_g, carb_g, activity_factor };
}
