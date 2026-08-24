import { describe, expect, it } from 'vitest';
import { PlanResponseSchema } from '@/lib/nutrition/ai-schema';
import { WorkoutPlanSchema } from '@/lib/workout/ai-schema';
import { buildStarterPlan, type StarterPlanInput } from './engine';

const baseInput: StarterPlanInput = {
  patientName: 'Ana',
  sex: 'female',
  birthDate: '1995-06-01',
  heightCm: 165,
  weightKg: 62,
  activityLevel: 'moderate',
  nutritionGoal: 'recomposition',
  restrictions: [],
  bodyFocusRegions: ['corpo_todo'],
  trainingLevel: 3,
  nutritionLevel: 3,
  trainingDaysPerWeek: 4,
  trainingEnvironment: 'gym',
};

describe('Apexy starter plan engine', () => {
  it('creates a deterministic 30-day bundle accepted by both schemas', () => {
    const now = new Date('2026-06-01T12:00:00-03:00');
    const first = buildStarterPlan(baseInput, now);
    const second = buildStarterPlan(baseInput, now);

    expect(first).toEqual(second);
    expect(first.validFrom).toBe('2026-06-01');
    expect(first.validUntil).toBe('2026-06-30');
    expect(first.workout.weekly_split).toHaveLength(4);
    expect(first.nutrition.days).toHaveLength(7);
    expect(() => PlanResponseSchema.parse(first.nutrition)).not.toThrow();
    expect(() => WorkoutPlanSchema.parse(first.workout)).not.toThrow();
  });

  it.each([1, 2, 3, 4, 5])('supports training and nutrition level %i', (level) => {
    const plan = buildStarterPlan({
      ...baseInput,
      trainingLevel: level,
      nutritionLevel: level,
      trainingDaysPerWeek: Math.max(2, Math.min(5, level + 1)),
    });

    expect(plan.trainingLevel).toBe(level);
    expect(plan.nutritionLevel).toBe(level);
    expect(plan.trainingLevelName).toBeTruthy();
    expect(plan.nutritionLevelName).toBeTruthy();
  });

  it('honors vegan, gluten-free and soy allergy constraints', () => {
    const plan = buildStarterPlan({
      ...baseInput,
      restrictions: ['vegano', 'sem_gluten', 'alergia_soja'],
    });
    const foodNames = plan.nutrition.days
      .flatMap((day) => day.meals)
      .flatMap((meal) => meal.options)
      .flatMap((option) => option.foods)
      .map((food) => food.name.toLowerCase());

    expect(foodNames.some((name) => name.includes('frango'))).toBe(false);
    expect(foodNames.some((name) => name.includes('ovo'))).toBe(false);
    expect(foodNames.some((name) => name.includes('tofu'))).toBe(false);
    expect(foodNames.some((name) => name.includes('pão'))).toBe(false);
  });

  it('adapts exercise names to the selected environment', () => {
    const bodyweight = buildStarterPlan({ ...baseInput, trainingEnvironment: 'bodyweight' });
    const gym = buildStarterPlan({ ...baseInput, trainingEnvironment: 'gym' });

    const bodyweightNames = bodyweight.workout.weekly_split.flatMap((day) => day.exercises.map((exercise) => exercise.name));
    const gymNames = gym.workout.weekly_split.flatMap((day) => day.exercises.map((exercise) => exercise.name));
    expect(bodyweightNames).toContain('Agachamento ao banco');
    expect(gymNames).toContain('Leg press');
  });

  it('applies low-impact safeguards for knee injury and herniated disc', () => {
    const plan = buildStarterPlan({
      ...baseInput,
      restrictions: ['lesao_joelho', 'hernia_disco'],
    });
    const exercises = plan.workout.weekly_split.flatMap((day) => day.exercises);

    expect(plan.clinicalAdaptations).toMatchObject({
      lowImpactTraining: true,
      avoidJumping: true,
    });
    expect(exercises.some((item) => item.name.includes('Afundo'))).toBe(false);
    expect(exercises.every((item) => item.notes?.includes('baixo impacto'))).toBe(true);
  });

  it('adds nutrition safeguards for hypertension and celiac disease', () => {
    const plan = buildStarterPlan({
      ...baseInput,
      restrictions: ['hipertensao', 'doenca_celiaca'],
    });

    expect(plan.clinicalAdaptations.limitSodium).toBe(true);
    expect(plan.clinicalAdaptations.glutenFreeRequired).toBe(true);
    expect(plan.nutrition.warnings.join(' ')).toContain('limite sódio');
    expect(plan.nutrition.warnings.join(' ')).toContain('contaminação cruzada');
  });

  it('uses multiple prioritized muscle groups in the generated workout', () => {
    const plan = buildStarterPlan({
      ...baseInput,
      trainingDaysPerWeek: 2,
      trainingEnvironment: 'gym',
      bodyFocusRegions: ['peito', 'ombros', 'triceps'],
      bodyFocusPriorities: {
        peito: 'primary',
        ombros: 'secondary',
        triceps: 'secondary',
      },
    });
    const firstDay = plan.workout.weekly_split[0].exercises.map((item) => item.name);

    expect(firstDay).toContain('Supino máquina');
    expect(firstDay).toContain('Desenvolvimento máquina');
    expect(firstDay).toContain('Tríceps na polia');
    expect(
      plan.workout.weekly_split[0].exercises.find((item) => item.name === 'Supino máquina')?.sets,
    ).toBe(4);
  });
});
