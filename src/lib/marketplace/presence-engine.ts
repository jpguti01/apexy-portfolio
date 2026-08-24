export type MarketplacePublicationKind = 'article' | 'case' | 'recipe' | 'workout' | 'video';

export interface PresenceSignal {
  id: string;
  label: string;
  detail: string;
  done: boolean;
  weight?: number;
  href?: string;
}

export interface PresenceScore {
  percent: number;
  completedWeight: number;
  totalWeight: number;
  completed: PresenceSignal[];
  missing: PresenceSignal[];
}

export interface PublicationSource {
  topic?: string;
  source?: string;
  angle?: string;
}

export interface MacroLeadInput {
  sex: 'female' | 'male';
  age: number;
  weightKg: number;
  heightCm: number;
  activity: 'sedentary' | 'light' | 'moderate' | 'high';
  goal: 'fat_loss' | 'hypertrophy' | 'performance' | 'health';
}

export interface MacroLeadEstimate {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  bmr: number;
  activityMultiplier: number;
}

const PUBLICATION_ROUTES: Record<MarketplacePublicationKind, string> = {
  article: '/marketplace/conteudo/blog/novo',
  case: '/marketplace/conteudo/portfolio/novo',
  recipe: '/marketplace/conteudo/receitas/novo',
  workout: '/marketplace/conteudo/treinos/novo',
  video: '/marketplace/conteudo/videos/novo',
};

const ACTIVITY_MULTIPLIER: Record<MacroLeadInput['activity'], number> = {
  sedentary: 1.2,
  light: 1.38,
  moderate: 1.55,
  high: 1.72,
};

const GOAL_CALORIE_DELTA: Record<MacroLeadInput['goal'], number> = {
  fat_loss: -350,
  hypertrophy: 280,
  performance: 120,
  health: 0,
};

const GOAL_PROTEIN_PER_KG: Record<MacroLeadInput['goal'], number> = {
  fat_loss: 2.1,
  hypertrophy: 2,
  performance: 1.8,
  health: 1.6,
};

export function computePresenceScore(signals: PresenceSignal[]): PresenceScore {
  const totalWeight = signals.reduce((sum, signal) => sum + (signal.weight ?? 1), 0);
  const completedWeight = signals.reduce(
    (sum, signal) => sum + (signal.done ? signal.weight ?? 1 : 0),
    0,
  );

  return {
    percent: totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0,
    completedWeight,
    totalWeight,
    completed: signals.filter((signal) => signal.done),
    missing: signals.filter((signal) => !signal.done),
  };
}

export function buildMarketplaceCreationHref(
  kind: MarketplacePublicationKind,
  source?: PublicationSource,
): string {
  const params = new URLSearchParams();
  if (source?.topic) params.set('topic', source.topic);
  if (source?.source) params.set('source', source.source);
  if (source?.angle) params.set('angle', source.angle);

  const query = params.toString();
  return query ? `${PUBLICATION_ROUTES[kind]}?${query}` : PUBLICATION_ROUTES[kind];
}

export function estimateMacroLead(input: MacroLeadInput): MacroLeadEstimate {
  const safeWeight = clamp(input.weightKg, 35, 250);
  const safeHeight = clamp(input.heightCm, 120, 230);
  const safeAge = clamp(input.age, 13, 90);
  const sexOffset = input.sex === 'male' ? 5 : -161;
  const bmr = Math.round((10 * safeWeight) + (6.25 * safeHeight) - (5 * safeAge) + sexOffset);
  const activityMultiplier = ACTIVITY_MULTIPLIER[input.activity];
  const calories = Math.max(1200, Math.round((bmr * activityMultiplier) + GOAL_CALORIE_DELTA[input.goal]));
  const proteinG = Math.round(safeWeight * GOAL_PROTEIN_PER_KG[input.goal]);
  const fatG = Math.round((calories * 0.28) / 9);
  const carbsG = Math.max(60, Math.round((calories - (proteinG * 4) - (fatG * 9)) / 4));

  return {
    calories,
    proteinG,
    carbsG,
    fatG,
    bmr,
    activityMultiplier,
  };
}

export function macroLeadSummary(input: MacroLeadInput, estimate: MacroLeadEstimate): string {
  return [
    `Objetivo: ${goalLabel(input.goal)}`,
    `Estimativa: ${estimate.calories} kcal`,
    `Macros: ${estimate.proteinG}g proteina, ${estimate.carbsG}g carboidratos, ${estimate.fatG}g gorduras`,
    `Base: ${input.weightKg} kg, ${input.heightCm} cm, ${input.age} anos`,
  ].join(' | ');
}

export function goalLabel(goal: MacroLeadInput['goal']): string {
  switch (goal) {
    case 'fat_loss':
      return 'emagrecimento';
    case 'hypertrophy':
      return 'hipertrofia';
    case 'performance':
      return 'performance';
    case 'health':
      return 'saude';
  }
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
