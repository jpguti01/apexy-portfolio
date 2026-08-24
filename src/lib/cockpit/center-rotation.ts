export interface CenterRotationInput {
  /** Hora de referência (default = new Date()). */
  now?: Date
  /** Peso atual, em kg. */
  weightKg: number | null
  /** Peso de ontem (pode ser null se sem dados). */
  weightYesterday: number | null
  /** Minutos planejados de treino pra hoje (soma de workouts não-feitos do dia). */
  plannedTrainingMinutes: number
  /** Se já houve registro de treino hoje. */
  trainedToday: boolean
  /** Hidratação atual em ml. */
  waterMl: number
  /** Goal de hidratação em ml. */
  waterGoalMl: number
  /** Adesão composta do dia (0-100). */
  adherencePct: number
}

export interface CenterRotation {
  value: string
  label: string
  /** Para hint visual de fase. */
  phase: 'morning' | 'pre_training' | 'post_training' | 'night'
}

export function computeCenterRotation(input: CenterRotationInput): CenterRotation {
  const now = input.now ?? new Date()
  const hour = now.getHours()

  // Manhã: até 11h → peso
  if (hour < 11) {
    return {
      value: input.weightKg !== null ? input.weightKg.toFixed(1) : '—',
      label: 'PESO HOJE',
      phase: 'morning',
    }
  }

  // Noite: após 19h → adesão do dia
  if (hour >= 19) {
    return {
      value: `${Math.round(input.adherencePct)}%`,
      label: 'ADESÃO DO DIA',
      phase: 'night',
    }
  }

  // 11h-19h: depende se já treinou
  if (input.trainedToday) {
    const pct = input.waterGoalMl > 0
      ? Math.round((input.waterMl / input.waterGoalMl) * 100)
      : 0
    return {
      value: `${pct}%`,
      label: 'HIDRATAÇÃO',
      phase: 'post_training',
    }
  }

  return {
    value: `${input.plannedTrainingMinutes} min`,
    label: 'TREINO PLANEJADO',
    phase: 'pre_training',
  }
}
