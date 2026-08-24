import { describe, it, expect } from 'vitest'
import { isCacheStale } from './cache'

describe('isCacheStale', () => {
  it('retorna true se invalidated_at preenchido', () => {
    expect(isCacheStale({
      generated_at: '2026-05-08T10:00:00Z',
      valid_for_date: '2026-05-08',
      invalidated_at: '2026-05-08T14:00:00Z',
      kind: 'greeting',
      patient_id: 'x',
      content: 'oi',
    } as any, '2026-05-08')).toBe(true)
  })

  it('retorna true se valid_for_date é diferente do hoje', () => {
    expect(isCacheStale({
      generated_at: '2026-05-07T10:00:00Z',
      valid_for_date: '2026-05-07',
      invalidated_at: null,
      kind: 'greeting',
      patient_id: 'x',
      content: 'oi',
    } as any, '2026-05-08')).toBe(true)
  })

  it('retorna false se válido pra hoje e não invalidado', () => {
    expect(isCacheStale({
      generated_at: '2026-05-08T10:00:00Z',
      valid_for_date: '2026-05-08',
      invalidated_at: null,
      kind: 'greeting',
      patient_id: 'x',
      content: 'oi',
    } as any, '2026-05-08')).toBe(false)
  })
})
