import type { DailyProgress } from './types'

interface Args {
  hasCheckin: boolean
  trained: boolean | null
  workoutsDone?: number
  workoutsTotal?: number
  mealsDone: number
  mealsTotal: number
  waterMl: number
  waterGoalMl: number
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))

export function computeDailyProgress(args: Args): DailyProgress {
  const workoutPct = args.trained || (args.workoutsDone ?? 0) > 0 ? 1 : 0
  const mealsPct    = args.mealsTotal > 0 ? clamp01(args.mealsDone / args.mealsTotal) : 0
  const waterPct    = args.waterGoalMl > 0 ? clamp01(args.waterMl / args.waterGoalMl) : 0
  const checkinPct  = args.hasCheckin ? 1 : 0

  const overallPct  = (workoutPct + mealsPct + waterPct + checkinPct) / 4

  return { workoutPct, mealsPct, waterPct, checkinPct, overallPct }
}
