import { describe, it, expect } from 'vitest'
import { computeCenterRotation } from './center-rotation'

describe('computeCenterRotation', () => {
  const baseInput = {
    weightKg: 86.2,
    weightYesterday: 86.5,
    plannedTrainingMinutes: 45,
    trainedToday: false,
    waterMl: 1500,
    waterGoalMl: 3000,
    adherencePct: 73,
  }

  it('manhã (08h) mostra peso', () => {
    const r = computeCenterRotation({ ...baseInput, now: new Date('2026-05-08T08:00:00') })
    expect(r.value).toBe('86.2')
    expect(r.label).toBe('PESO HOJE')
  })

  it('pré-treino (13h, sem treino feito) mostra treino planejado', () => {
    const r = computeCenterRotation({ ...baseInput, now: new Date('2026-05-08T13:00:00') })
    expect(r.value).toBe('45 min')
    expect(r.label).toBe('TREINO PLANEJADO')
  })

  it('pós-treino (15h, com treino feito) mostra hidratação %', () => {
    const r = computeCenterRotation({ ...baseInput, trainedToday: true, now: new Date('2026-05-08T15:00:00') })
    expect(r.value).toBe('50%')
    expect(r.label).toBe('HIDRATAÇÃO')
  })

  it('noite (20h) mostra adesão do dia', () => {
    const r = computeCenterRotation({ ...baseInput, now: new Date('2026-05-08T20:00:00') })
    expect(r.value).toBe('73%')
    expect(r.label).toBe('ADESÃO DO DIA')
  })

  it('manhã sem peso de ontem mostra apenas peso atual', () => {
    const r = computeCenterRotation({
      ...baseInput,
      weightYesterday: null,
      now: new Date('2026-05-08T08:00:00'),
    })
    expect(r.value).toBe('86.2')
    expect(r.label).toBe('PESO HOJE')
  })
})
