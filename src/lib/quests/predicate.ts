import type { CompletionCheck, PatientQuestState } from './types'

export function evaluatePredicate(check: CompletionCheck, state: PatientQuestState): boolean {
  switch (check.kind) {
    case 'water_ml_min':
      return state.waterMl >= check.value
    case 'sectors_done_min':
      return state.sectorsDone >= check.value
    case 'meals_done_min':
      return state.mealsDone >= check.value
    case 'workout_done_today':
      return state.workoutDoneToday
    case 'checkin_done_today':
      return state.checkinDoneToday
    default:
      return false
  }
}
