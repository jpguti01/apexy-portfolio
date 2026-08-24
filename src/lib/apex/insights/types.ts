export type InsightKind = 'greeting' | 'weight' | 'adherence' | 'streak'

/** Contexto agregado que alimenta os 4 prompts. */
export interface InsightContextInput {
  patientName: string
  /** YYYY-MM-DD do dia. */
  today: string
  hour: number
  /** Específico do greeting. */
  goal: string | null

  /** Específico do weight insight. */
  weight: {
    currentKg: number | null
    targetKg: number | null
    deltaWeekKg: number | null
    deltaPlanStartKg: number | null
  }

  /** Específico do adherence insight. */
  adherence: {
    pct: number
    sectorsDone: number
    sectorsPending: string[]
  }

  /** Específico do streak insight. */
  streak: {
    currentDays: number
    bestDays: number
    isRecordToday: boolean
  }
}

export interface InsightContent {
  kind: InsightKind
  /** Texto pronto pra UI, max 500 chars. */
  text: string
  generatedAt: string
}
