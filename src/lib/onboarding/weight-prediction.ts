export type Goal = 'lose_fat' | 'gain_muscle' | 'maintain' | 'recomp';
export type PaceLevel = 'maintenance' | 'sustainable' | 'accelerated' | 'aggressive';

export interface CurvePoint {
  weekIndex: number;
  date: Date;
  weight: number;
  rangeLow: number;
  rangeHigh: number;
  isRealistic: boolean;
}

export interface CurveInput {
  currentWeightKg: number;
  targetWeightKg: number;
  targetDate: Date;
  goal: Goal;
  today?: Date;
}

export interface GoalRecommendation {
  targetWeightKg: number;
  weeks: number;
  weeklyDeltaKg: number;
}

export interface MetabolicProfile {
  sex: 'male' | 'female' | 'unspecified';
  age: number;
  heightCm: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'intense' | 'athlete';
}

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;
const ACTIVITY_FACTORS: Record<MetabolicProfile['activityLevel'], number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  intense: 1.725,
  athlete: 1.9,
};

function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function maxWeeklyDelta(goal: Goal): number {
  if (goal === 'lose_fat') return -0.5;
  if (goal === 'gain_muscle') return 0.25;
  return 0;
}

export function recommendGoalPlan(currentWeightKg: number, goal: Goal): GoalRecommendation {
  if (goal === 'maintain' || goal === 'recomp') {
    return { targetWeightKg: roundHalf(currentWeightKg), weeks: 12, weeklyDeltaKg: 0 };
  }

  const changeRatio = goal === 'lose_fat' ? -0.05 : 0.03;
  const targetWeightKg = roundHalf(currentWeightKg * (1 + changeRatio));
  const preferredWeekly = maxWeeklyDelta(goal);
  const weeks = Math.min(
    52,
    Math.max(6, Math.ceil(Math.abs(targetWeightKg - currentWeightKg) / Math.abs(preferredWeekly)))
  );

  return {
    targetWeightKg,
    weeks,
    weeklyDeltaKg: (targetWeightKg - currentWeightKg) / weeks,
  };
}

export function classifyPace(
  currentWeightKg: number,
  targetWeightKg: number,
  weeks: number,
  goal: Goal
): PaceLevel {
  const weekly = (targetWeightKg - currentWeightKg) / Math.max(1, weeks);
  const magnitude = Math.abs(weekly);

  if (magnitude < 0.1) return 'maintenance';
  if (
    (goal === 'lose_fat' && weekly > 0) ||
    (goal === 'gain_muscle' && weekly < 0) ||
    ((goal === 'maintain' || goal === 'recomp') && magnitude >= 0.1)
  ) {
    return 'aggressive';
  }
  if (goal === 'lose_fat') {
    if (magnitude <= 0.5) return 'sustainable';
    if (magnitude <= 0.8) return 'accelerated';
    return 'aggressive';
  }
  if (goal === 'gain_muscle') {
    if (magnitude <= 0.25) return 'sustainable';
    if (magnitude <= 0.5) return 'accelerated';
    return 'aggressive';
  }
  return 'maintenance';
}

export function estimateDailyCalories(
  currentWeightKg: number,
  targetWeightKg: number,
  weeks: number,
  profile?: MetabolicProfile
): number | null {
  if (
    !profile ||
    profile.age < 18 ||
    profile.heightCm < 120 ||
    currentWeightKg < 30
  ) {
    return null;
  }

  const sexConstant = profile.sex === 'male' ? 5 : profile.sex === 'female' ? -161 : -78;
  const bmr = 10 * currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + sexConstant;
  const maintenance = bmr * ACTIVITY_FACTORS[profile.activityLevel];
  const weeklyDelta = (targetWeightKg - currentWeightKg) / Math.max(1, weeks);
  const dailyEnergyChange = (weeklyDelta * 7700) / 7;
  const estimate = maintenance + Math.max(-750, Math.min(500, dailyEnergyChange));

  return Math.round(Math.max(1200, estimate) / 50) * 50;
}

export function predictWeightCurve(input: CurveInput): CurvePoint[] {
  const today = input.today ?? new Date();
  const totalWeeks = Math.max(
    1,
    Math.round((input.targetDate.getTime() - today.getTime()) / MS_PER_WEEK)
  );
  const pace = classifyPace(
    input.currentWeightKg,
    input.targetWeightKg,
    totalWeeks,
    input.goal
  );
  const isRealistic = pace !== 'aggressive';
  const delta = input.targetWeightKg - input.currentWeightKg;

  return Array.from({ length: totalWeeks + 1 }, (_, weekIndex) => {
    const progress = weekIndex / totalWeeks;
    // Smoothstep gives a responsive start and a natural slowdown near the goal.
    const eased = progress * progress * (3 - 2 * progress);
    const weight = input.currentWeightKg + delta * eased;
    const uncertainty = 0.15 + progress * 0.45;

    return {
      weekIndex,
      date: new Date(today.getTime() + weekIndex * MS_PER_WEEK),
      weight: Math.round(weight * 10) / 10,
      rangeLow: Math.round((weight - uncertainty) * 10) / 10,
      rangeHigh: Math.round((weight + uncertainty) * 10) / 10,
      isRealistic,
    };
  });
}
