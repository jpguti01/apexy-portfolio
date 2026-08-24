import type { PlanResponse, MealOptionT, FoodItemT, MealT } from '@/lib/nutrition/ai-schema';
import { computeTargets, type ActivityLevel, type NutritionGoal, type Sex } from '@/lib/nutrition/targets';
import type { WorkoutPlan, WorkoutExercise } from '@/lib/workout/ai-schema';
import {
  deriveClinicalAdaptations,
  type ClinicalAdaptations,
} from '@/lib/onboarding/restriction-logic';
import {
  NUTRITION_LEVELS,
  STARTER_ENGINE_VERSION,
  TRAINING_LEVELS,
  starterLevel,
  type StarterLevel,
  type TrainingEnvironment,
} from './levels';

export interface StarterPlanInput {
  patientName: string;
  sex: string | null;
  birthDate: string | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string | null;
  nutritionGoal: string | null;
  restrictions: string[];
  bodyFocusRegions: string[];
  bodyFocusPriorities?: Record<string, 'primary' | 'secondary'>;
  trainingLevel: number | null;
  nutritionLevel: number | null;
  trainingDaysPerWeek: number | null;
  trainingEnvironment: string | null;
}

export interface StarterPlanBundle {
  engineVersion: string;
  validFrom: string;
  validUntil: string;
  trainingLevel: StarterLevel;
  nutritionLevel: StarterLevel;
  trainingLevelName: string;
  nutritionLevelName: string;
  targets: { kcal: number; protein_g: number; carbs_g: number; fat_g: number };
  clinicalAdaptations: ClinicalAdaptations;
  nutrition: PlanResponse;
  workout: WorkoutPlan;
}

type Portion = FoodItemT & { grams: number };
type ExerciseKey = keyof typeof EXERCISES;

const PORTIONS = {
  oats: portion('Aveia em flocos', 50, 190, 7, 33, 4),
  glutenFreeOats: portion('Aveia certificada sem glúten', 50, 190, 7, 33, 4),
  yogurt: portion('Iogurte natural', 170, 110, 9, 12, 3),
  plantDrink: portion('Bebida vegetal sem açúcar', 200, 80, 3, 10, 3),
  banana: portion('Banana', 100, 90, 1, 23, 0),
  apple: portion('Maçã', 130, 72, 0, 19, 0),
  eggs: portion('Ovos mexidos', 100, 145, 13, 1, 10),
  bread: portion('Pão integral', 60, 155, 6, 28, 2),
  tapioca: portion('Tapioca', 70, 165, 0, 41, 0),
  chicken: portion('Peito de frango grelhado', 140, 230, 43, 0, 5),
  beef: portion('Patinho moído', 120, 220, 30, 0, 10),
  fish: portion('Filé de peixe grelhado', 150, 190, 34, 0, 5),
  tofu: portion('Tofu grelhado', 140, 200, 21, 4, 12),
  lentils: portion('Lentilha cozida', 160, 185, 14, 32, 1),
  chickpeas: portion('Grão-de-bico cozido', 150, 205, 13, 30, 3),
  rice: portion('Arroz cozido', 130, 170, 3, 37, 1),
  beans: portion('Feijão cozido', 120, 145, 9, 26, 1),
  sweetPotato: portion('Batata-doce cozida', 180, 155, 3, 36, 0),
  salad: portion('Salada variada', 150, 45, 3, 8, 0),
  vegetables: portion('Legumes cozidos', 160, 70, 4, 13, 1),
  oliveOil: portion('Azeite de oliva', 10, 90, 0, 0, 10),
  avocado: portion('Abacate', 80, 130, 2, 7, 12),
};

const EXERCISES = {
  squat: {
    bodyweight: 'Agachamento ao banco', home_basic: 'Agachamento goblet', gym: 'Leg press',
    muscle: 'quadríceps',
  },
  hinge: {
    bodyweight: 'Bom-dia sem carga', home_basic: 'Levantamento romeno com halteres', gym: 'Levantamento romeno',
    muscle: 'posteriores',
  },
  horizontalPush: {
    bodyweight: 'Flexão inclinada', home_basic: 'Supino com halteres', gym: 'Supino máquina',
    muscle: 'peito',
  },
  horizontalPull: {
    bodyweight: 'Remada isométrica com toalha', home_basic: 'Remada unilateral com halter', gym: 'Remada baixa',
    muscle: 'costas',
  },
  verticalPush: {
    bodyweight: 'Flexão pike assistida', home_basic: 'Desenvolvimento com halteres', gym: 'Desenvolvimento máquina',
    muscle: 'ombros',
  },
  verticalPull: {
    bodyweight: 'Retração escapular no chão', home_basic: 'Puxada com faixa elástica', gym: 'Puxada frontal',
    muscle: 'costas',
  },
  lunge: {
    bodyweight: 'Afundo com apoio', home_basic: 'Afundo com halteres', gym: 'Afundo no Smith',
    muscle: 'quadríceps',
  },
  glute: {
    bodyweight: 'Ponte de glúteos', home_basic: 'Elevação pélvica com halter', gym: 'Elevação pélvica máquina',
    muscle: 'glúteos',
  },
  core: {
    bodyweight: 'Prancha frontal', home_basic: 'Dead bug com faixa', gym: 'Pallof press',
    muscle: 'core',
  },
  calf: {
    bodyweight: 'Panturrilha em pé', home_basic: 'Panturrilha unilateral com halter', gym: 'Panturrilha máquina',
    muscle: 'panturrilha',
  },
  biceps: {
    bodyweight: 'Rosca isométrica com toalha', home_basic: 'Rosca com halteres', gym: 'Rosca na polia',
    muscle: 'bíceps',
  },
  triceps: {
    bodyweight: 'Flexão fechada inclinada', home_basic: 'Tríceps francês com halter', gym: 'Tríceps na polia',
    muscle: 'tríceps',
  },
} as const;

function portion(name: string, grams: number, kcal: number, p: number, c: number, f: number): Portion {
  return { name, grams, qty: `${grams} g`, kcal, p, c, f };
}

function dateInSaoPaulo(date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00-03:00`);
  value.setDate(value.getDate() + days);
  return dateInSaoPaulo(value);
}

function calculateAge(birthDate: string): number {
  const birth = new Date(`${birthDate}T12:00:00`);
  return Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
}

function mapSex(value: string | null): Sex {
  if (value === 'male' || value === 'M') return 'male';
  if (value === 'female' || value === 'F') return 'female';
  return 'unspecified';
}

function mapActivity(value: string | null): ActivityLevel {
  const allowed: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'intense', 'athlete'];
  return allowed.includes(value as ActivityLevel) ? value as ActivityLevel : 'light';
}

function mapGoal(value: string | null): NutritionGoal {
  const allowed: NutritionGoal[] = ['cutting', 'bulking', 'maintenance', 'recomposition', 'food_reeducation'];
  return allowed.includes(value as NutritionGoal) ? value as NutritionGoal : 'maintenance';
}

function scaleOption(name: string, foods: Portion[], targetKcal: number, portionStep: number): MealOptionT {
  const baseKcal = foods.reduce((sum, food) => sum + food.kcal, 0);
  const factor = Math.max(0.65, Math.min(1.5, targetKcal / Math.max(baseKcal, 1)));
  return {
    name,
    foods: foods.map((food) => {
      const grams = Math.max(portionStep, Math.round((food.grams * factor) / portionStep) * portionStep);
      const ratio = grams / food.grams;
      return {
        name: food.name,
        qty: `${grams} g`,
        kcal: Math.round(food.kcal * ratio),
        p: Math.round(food.p * ratio * 10) / 10,
        c: Math.round(food.c * ratio * 10) / 10,
        f: Math.round(food.f * ratio * 10) / 10,
      };
    }),
  };
}

function buildNutrition(
  targets: StarterPlanBundle['targets'],
  restrictions: string[],
  level: StarterLevel,
): PlanResponse {
  const selected = new Set(restrictions);
  const vegan = selected.has('vegano');
  const vegetarian = vegan || selected.has('vegetariano');
  const dairyFree = vegan || selected.has('sem_lactose');
  const glutenFree = selected.has('sem_gluten') || selected.has('doenca_celiaca');
  const noEgg = vegan || selected.has('alergia_ovo');
  const noSoy = selected.has('alergia_soja');
  const noSeafood = vegetarian || selected.has('sem_frutos_do_mar');
  const noRedMeat = vegetarian || selected.has('sem_carne_vermelha');
  const religiousMeatRestriction = selected.has('kosher') || selected.has('halal');

  const oats = glutenFree ? PORTIONS.glutenFreeOats : PORTIONS.oats;
  const breakfastProtein = dairyFree
    ? (noSoy ? PORTIONS.chickpeas : PORTIONS.tofu)
    : PORTIONS.yogurt;
  const mainProteinA = vegetarian
    ? (noSoy ? PORTIONS.lentils : PORTIONS.tofu)
    : PORTIONS.chicken;
  const mainProteinB = vegetarian
    ? PORTIONS.chickpeas
    : religiousMeatRestriction
      ? PORTIONS.lentils
      : noSeafood
        ? (noRedMeat ? PORTIONS.chicken : PORTIONS.beef)
        : PORTIONS.fish;
  const bread = glutenFree ? PORTIONS.tapioca : PORTIONS.bread;

  const split = [0.22, 0.1, 0.3, 0.13, 0.25];
  const portionSteps: Record<StarterLevel, number> = { 1: 25, 2: 20, 3: 10, 4: 5, 5: 1 };
  const optionLimit = level === 1 ? 1 : 2;
  const meals: Array<{ type: MealT['type']; time: string; options: Array<[string, Portion[]]> }> = [
    {
      type: 'cafe', time: '07:00', options: [
        ['Aveia, fruta e proteína', [oats, dairyFree ? PORTIONS.plantDrink : PORTIONS.yogurt, PORTIONS.banana]],
        ['Opção prática', noEgg ? [bread, breakfastProtein, PORTIONS.apple] : [PORTIONS.eggs, bread, PORTIONS.apple]],
      ],
    },
    {
      type: 'lanche_manha', time: '10:00', options: [
        ['Fruta e proteína', [PORTIONS.apple, breakfastProtein]],
        ['Banana e complemento', [PORTIONS.banana, noEgg ? breakfastProtein : PORTIONS.eggs]],
      ],
    },
    {
      type: 'almoco', time: '12:30', options: [
        ['Prato brasileiro', [PORTIONS.rice, PORTIONS.beans, mainProteinA, PORTIONS.salad, PORTIONS.oliveOil]],
        ['Almoço alternativo', [PORTIONS.sweetPotato, mainProteinB, PORTIONS.vegetables, PORTIONS.oliveOil]],
      ],
    },
    {
      type: 'lanche_tarde', time: '16:00', options: [
        ['Lanche estruturado', [bread, breakfastProtein, PORTIONS.apple]],
        ['Opção com fruta', [PORTIONS.banana, dairyFree ? PORTIONS.avocado : PORTIONS.yogurt]],
      ],
    },
    {
      type: 'jantar', time: '19:30', options: [
        ['Jantar completo', [PORTIONS.rice, mainProteinB, PORTIONS.vegetables, PORTIONS.oliveOil]],
        ['Jantar alternativo', [PORTIONS.sweetPotato, mainProteinA, PORTIONS.salad, PORTIONS.oliveOil]],
      ],
    },
  ];

  const warnings = [
    'Plano inicial automatizado de 30 dias. Valores nutricionais são estimativas e não substituem avaliação profissional.',
    `Nível de alimentação ${level} — ${NUTRITION_LEVELS[level].name}.`,
  ];
  if (selected.has('cetogenica')) {
    warnings.push('A preferência cetogênica não foi aplicada automaticamente; protocolos restritivos exigem avaliação profissional.');
  }
  if (religiousMeatRestriction) {
    warnings.push('Confirme certificação e origem dos alimentos conforme suas práticas religiosas.');
  }
  if (selected.has('hipertensao')) {
    warnings.push('Proteção para hipertensão ativa: priorize alimentos in natura, limite sódio e evite estimulantes.');
  }
  if (selected.has('doenca_celiaca')) {
    warnings.push('Proteção para doença celíaca ativa: use apenas alimentos certificados sem glúten e evite contaminação cruzada.');
  }

  const days = Array.from({ length: 7 }, (_, dayIndex) => ({
    day: dayIndex + 1,
    meals: meals.map((meal, mealIndex) => {
      const ordered = dayIndex % 2 === 0 ? meal.options : [...meal.options].reverse();
      return {
        type: meal.type,
        time: meal.time,
        options: ordered
          .slice(0, optionLimit)
          .map(([name, foods]) => scaleOption(
            name,
            foods,
            targets.kcal * split[mealIndex],
            portionSteps[level],
          )),
      };
    }),
  }));

  return { days, warnings };
}

function environment(value: string | null): TrainingEnvironment {
  if (value === 'home_basic' || value === 'gym') return value;
  return 'bodyweight';
}

function exercise(
  key: ExerciseKey,
  env: TrainingEnvironment,
  level: StarterLevel,
  index: number,
  adaptations: ClinicalAdaptations,
  focusPriority?: 'primary' | 'secondary',
): WorkoutExercise {
  const definition = EXERCISES[key];
  const setsByLevel = [2, 3, 3, 4, 4] as const;
  const repsByLevel = ['10-12', '8-12', '8-12', '6-10', '5-10'] as const;
  const restByLevel = [60, 75, 90, 105, 120] as const;
  const isCore = key === 'core';
  return {
    name: definition[env],
    muscle_group: definition.muscle,
    sets: adaptations.lowImpactTraining
      ? setsByLevel[level - 1]
      : Math.min(5, setsByLevel[level - 1] + (focusPriority === 'primary' ? 1 : 0)),
    reps: isCore ? (level <= 2 ? '20-30s' : '30-45s') : repsByLevel[level - 1],
    rest_seconds: isCore ? 45 : restByLevel[level - 1],
    notes: adaptations.lowImpactTraining
      ? 'Protocolo de baixo impacto: sem saltos, sem dor e com amplitude confortável. Interrompa se houver sintomas.'
      : focusPriority === 'primary'
      ? `Foco principal: uma série adicional, mantendo ${level <= 2 ? '3' : '2'} repetições em reserva.`
      : index < 4
      ? `Mantenha ${level <= 2 ? '3' : '2'} repetições em reserva e interrompa se houver dor.`
      : 'Execução controlada, sem buscar falha muscular neste plano inicial.',
  };
}

function focusExercises(
  regions: string[],
  priorities: Record<string, 'primary' | 'secondary'>,
): Array<{ key: ExerciseKey; priority: 'primary' | 'secondary' }> {
  const map: Record<string, ExerciseKey> = {
    peito: 'horizontalPush', costas: 'horizontalPull', abdomen: 'core', core: 'core',
    bracos: 'biceps', biceps: 'biceps', triceps: 'triceps', pernas: 'squat',
    posteriores: 'hinge', gluteos: 'glute', ombros: 'verticalPush', panturrilha: 'calf',
  };
  const unique = new Map<ExerciseKey, 'primary' | 'secondary'>();
  for (const region of regions) {
    const key = map[region];
    if (!key) continue;
    const priority = priorities[region] ?? 'secondary';
    if (!unique.has(key) || priority === 'primary') unique.set(key, priority);
  }
  return Array.from(unique, ([key, priority]) => ({ key, priority }))
    .sort((a, b) => Number(b.priority === 'primary') - Number(a.priority === 'primary'))
    .slice(0, 3);
}

function buildWorkout(
  level: StarterLevel,
  requestedDays: number | null,
  env: TrainingEnvironment,
  regions: string[],
  adaptations: ClinicalAdaptations,
  priorities: Record<string, 'primary' | 'secondary'> = {},
): WorkoutPlan {
  const days = Math.max(2, Math.min(5, Math.round(requestedDays ?? Math.min(5, level + 1))));
  const splits: Record<number, Array<{ label: string; title: string; keys: ExerciseKey[] }>> = {
    2: [
      { label: 'A', title: 'Corpo inteiro A', keys: ['squat', 'horizontalPush', 'horizontalPull', 'hinge', 'core'] },
      { label: 'B', title: 'Corpo inteiro B', keys: ['lunge', 'verticalPush', 'verticalPull', 'glute', 'core'] },
    ],
    3: [
      { label: 'A', title: 'Base e empurrar', keys: ['squat', 'horizontalPush', 'horizontalPull', 'glute', 'core'] },
      { label: 'B', title: 'Posteriores e puxar', keys: ['hinge', 'verticalPull', 'verticalPush', 'lunge', 'core'] },
      { label: 'C', title: 'Corpo inteiro', keys: ['squat', 'horizontalPush', 'horizontalPull', 'glute', 'calf'] },
    ],
    4: [
      { label: 'Superior A', title: 'Membros superiores A', keys: ['horizontalPush', 'horizontalPull', 'verticalPush', 'verticalPull', 'biceps', 'triceps'] },
      { label: 'Inferior A', title: 'Membros inferiores A', keys: ['squat', 'hinge', 'lunge', 'calf', 'core'] },
      { label: 'Superior B', title: 'Membros superiores B', keys: ['verticalPush', 'verticalPull', 'horizontalPush', 'horizontalPull', 'triceps', 'biceps'] },
      { label: 'Inferior B', title: 'Membros inferiores B', keys: ['glute', 'lunge', 'hinge', 'squat', 'core'] },
    ],
    5: [
      { label: 'Push', title: 'Empurrar', keys: ['horizontalPush', 'verticalPush', 'triceps', 'core'] },
      { label: 'Pull', title: 'Puxar', keys: ['horizontalPull', 'verticalPull', 'biceps', 'hinge'] },
      { label: 'Legs', title: 'Pernas', keys: ['squat', 'lunge', 'hinge', 'glute', 'calf'] },
      { label: 'Superior', title: 'Membros superiores', keys: ['horizontalPush', 'horizontalPull', 'verticalPush', 'verticalPull', 'biceps', 'triceps'] },
      { label: 'Inferior', title: 'Membros inferiores', keys: ['squat', 'hinge', 'lunge', 'glute', 'core'] },
    ],
  };
  const focuses = focusExercises(regions, priorities);

  return {
    weekly_split: splits[days].map((day) => {
      const additions = focuses
        .map((focus) => focus.key)
        .filter((key) => !day.keys.includes(key))
        .slice(0, Math.max(0, 7 - day.keys.length));
      const keys = [...day.keys, ...additions];
      const protectedKeys = adaptations.lowImpactTraining
        ? keys.map((key) => key === 'lunge' ? 'glute' : key) as ExerciseKey[]
        : keys;
      const focusPriorityByKey = new Map(focuses.map((focus) => [focus.key, focus.priority]));
      const exercises = protectedKeys.map((key, index) => exercise(
        key,
        env,
        level,
        index,
        adaptations,
        focusPriorityByKey.get(key),
      ));
      return {
        day_label: day.label,
        title: day.title,
        estimated_duration_min: Math.min(75, 20 + exercises.length * 7),
        exercises,
      };
    }),
  };
}

export function buildStarterPlan(input: StarterPlanInput, now = new Date()): StarterPlanBundle {
  if (!input.birthDate || !input.heightCm || !input.weightKg) {
    throw new Error('starter_profile_incomplete');
  }
  const age = calculateAge(input.birthDate);
  if (age < 18) throw new Error('starter_profile_underage');

  const trainingLevel = starterLevel(input.trainingLevel);
  const nutritionLevel = starterLevel(input.nutritionLevel);
  const computed = computeTargets({
    sex: mapSex(input.sex),
    age,
    height_cm: input.heightCm,
    weight_kg: input.weightKg,
    activity_level: mapActivity(input.activityLevel),
    somatotype: 'mesomorph',
    goal: mapGoal(input.nutritionGoal),
  });
  const targets = {
    kcal: computed.kcal,
    protein_g: computed.protein_g,
    carbs_g: computed.carb_g,
    fat_g: computed.fat_g,
  };
  const validFrom = dateInSaoPaulo(now);
  const clinicalAdaptations = deriveClinicalAdaptations(input.restrictions);

  return {
    engineVersion: STARTER_ENGINE_VERSION,
    validFrom,
    validUntil: addDays(validFrom, 29),
    trainingLevel,
    nutritionLevel,
    trainingLevelName: TRAINING_LEVELS[trainingLevel].name,
    nutritionLevelName: NUTRITION_LEVELS[nutritionLevel].name,
    targets,
    clinicalAdaptations,
    nutrition: buildNutrition(targets, input.restrictions, nutritionLevel),
    workout: buildWorkout(
      trainingLevel,
      input.trainingDaysPerWeek,
      environment(input.trainingEnvironment),
      input.bodyFocusRegions,
      clinicalAdaptations,
      input.bodyFocusPriorities,
    ),
  };
}
