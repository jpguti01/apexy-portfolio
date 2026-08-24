import type { Database } from '@/types/database'

export type QuestStatus = 'pending' | 'completed' | 'skipped' | 'expired'
export type QuestCategory = 'hydration' | 'training' | 'meal' | 'checkin' | 'streak' | 'multi'
export type QuestDifficulty = 'easy' | 'medium' | 'hard'

export type CompletionCheck =
  | { kind: 'water_ml_min'; value: number }
  | { kind: 'sectors_done_min'; value: 1 | 2 | 3 | 4 }
  | { kind: 'meals_done_min'; value: number }
  | { kind: 'workout_done_today' }
  | { kind: 'checkin_done_today' }

export interface PatientQuestState {
  waterMl: number
  sectorsDone: number
  mealsDone: number
  workoutDoneToday: boolean
  checkinDoneToday: boolean
}

export type QuestTemplateRow = Database['public']['Tables']['quest_templates']['Row']
export type DailyQuestRow = Database['public']['Tables']['daily_quests']['Row']

export interface QuestForUI {
  id: string
  title: string
  description: string
  difficulty: QuestDifficulty
  rewardTokens: number
  category: QuestCategory
  status: QuestStatus
  completedAt: string | null
}
