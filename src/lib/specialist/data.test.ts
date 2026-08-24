import { describe, it, expect } from 'vitest'
import { computeLastActivityLabel } from './data'

describe('computeLastActivityLabel', () => {
  it('retorna null se nunca revisado', () => {
    const result = computeLastActivityLabel(null)
    expect(result).toEqual({ type: null, at: null, label: null })
  })

  it('retorna "hoje" se revisado hoje', () => {
    const today = new Date().toISOString()
    const result = computeLastActivityLabel(today)
    expect(result.type).toBe('plan_review')
    expect(result.label).toBe('Revisou seu plano hoje')
  })

  it('retorna "ontem" se revisado há 1 dia', () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const result = computeLastActivityLabel(yesterday)
    expect(result.label).toBe('Revisou seu plano ontem')
  })

  it('retorna "há N dias" se revisado há mais de 1 dia', () => {
    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    const result = computeLastActivityLabel(fiveDaysAgo)
    expect(result.label).toBe('Revisou seu plano há 5 dias')
  })
})
