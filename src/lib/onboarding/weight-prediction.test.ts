import { describe, expect, it } from 'vitest';
import {
  classifyPace,
  estimateDailyCalories,
  maxWeeklyDelta,
  predictWeightCurve,
  recommendGoalPlan,
} from './weight-prediction';

describe('weight prediction', () => {
  it('returns the preferred weekly pace for each goal', () => {
    expect(maxWeeklyDelta('lose_fat')).toBe(-0.5);
    expect(maxWeeklyDelta('gain_muscle')).toBe(0.25);
    expect(maxWeeklyDelta('maintain')).toBe(0);
  });

  it('recommends a conservative target and derives its duration', () => {
    expect(recommendGoalPlan(80, 'lose_fat')).toEqual({
      targetWeightKg: 76,
      weeks: 8,
      weeklyDeltaKg: -0.5,
    });
    expect(recommendGoalPlan(80, 'maintain')).toEqual({
      targetWeightKg: 80,
      weeks: 12,
      weeklyDeltaKg: 0,
    });
  });

  it('classifies sustainable, accelerated and aggressive loss rates', () => {
    expect(classifyPace(80, 74, 12, 'lose_fat')).toBe('sustainable');
    expect(classifyPace(80, 72, 12, 'lose_fat')).toBe('accelerated');
    expect(classifyPace(80, 65, 12, 'lose_fat')).toBe('aggressive');
  });

  it('creates a smooth curve that reaches the selected goal', () => {
    const points = predictWeightCurve({
      currentWeightKg: 80,
      targetWeightKg: 74,
      targetDate: new Date('2026-03-26'),
      goal: 'lose_fat',
      today: new Date('2026-01-01'),
    });

    expect(points).toHaveLength(13);
    expect(points[0].weight).toBe(80);
    expect(points[6].weight).toBe(77);
    expect(points[12].weight).toBe(74);
    expect(points[12].isRealistic).toBe(true);
  });

  it('marks an aggressive override without silently changing its target', () => {
    const points = predictWeightCurve({
      currentWeightKg: 90,
      targetWeightKg: 70,
      targetDate: new Date('2026-02-01'),
      goal: 'lose_fat',
      today: new Date('2026-01-01'),
    });

    expect(points.at(-1)?.weight).toBe(70);
    expect(points.at(-1)?.isRealistic).toBe(false);
  });

  it('estimates calories from the completed metabolic profile', () => {
    const kcal = estimateDailyCalories(80, 74, 12, {
      sex: 'male',
      age: 30,
      heightCm: 180,
      activityLevel: 'moderate',
    });

    expect(kcal).toBe(2200);
  });
});
