import { describe, it, expect } from 'vitest'
import { validateReviewInput } from './reviews'

describe('validateReviewInput', () => {
  it('rejeita summary vazio', () => {
    expect(validateReviewInput({ summary: '' })).toEqual({ ok: false, error: 'Summary obrigatório' })
  })

  it('rejeita summary > 500 chars', () => {
    expect(validateReviewInput({ summary: 'a'.repeat(501) })).toEqual({ ok: false, error: 'Summary muito longo (max 500)' })
  })

  it('aceita summary válido', () => {
    expect(validateReviewInput({ summary: 'Aumentei proteína no jantar.' })).toEqual({ ok: true })
  })
})
