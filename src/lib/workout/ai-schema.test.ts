import { describe, it, expect } from 'vitest'
import { WorkoutPlanSchema } from './ai-schema'

const validPayload = {
  weekly_split: [
    {
      day_label: 'A',
      title: 'Peito & Triceps',
      estimated_duration_min: 60,
      exercises: [
        {
          name: 'Supino reto',
          muscle_group: 'peito',
          sets: 4,
          reps: '8-10',
          rest_seconds: 90,
        },
      ],
    },
  ],
}

describe('WorkoutPlanSchema', () => {
  it('valida payload correto', () => {
    const r = WorkoutPlanSchema.safeParse(validPayload)
    expect(r.success).toBe(true)
  })

  it('rejeita weekly_split vazio', () => {
    const r = WorkoutPlanSchema.safeParse({ weekly_split: [] })
    expect(r.success).toBe(false)
  })

  it('rejeita exercicio sem name', () => {
    const bad = JSON.parse(JSON.stringify(validPayload))
    delete bad.weekly_split[0].exercises[0].name
    expect(WorkoutPlanSchema.safeParse(bad).success).toBe(false)
  })

  it('aceita reps como string', () => {
    const ok1 = JSON.parse(JSON.stringify(validPayload))
    ok1.weekly_split[0].exercises[0].reps = '12'
    expect(WorkoutPlanSchema.safeParse(ok1).success).toBe(true)

    const ok2 = JSON.parse(JSON.stringify(validPayload))
    ok2.weekly_split[0].exercises[0].reps = 'AMRAP'
    expect(WorkoutPlanSchema.safeParse(ok2).success).toBe(true)
  })
})
