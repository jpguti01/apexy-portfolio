import { describe, it, expect } from 'vitest'
import { pickQuestTemplate } from './assignment'

const pool = [
  { id: 'a', slug: 'water_3l_today', is_active: true, tier_floor: 'free' as const },
  { id: 'b', slug: 'workout_today', is_active: true, tier_floor: 'free' as const },
  { id: 'c', slug: 'meals_5_today', is_active: true, tier_floor: 'pro' as const },
] as any

describe('pickQuestTemplate', () => {
  it('retorna 1 template do pool quando recentSlugs vazio', () => {
    const result = pickQuestTemplate(pool, [], 'pro')
    expect(result).not.toBeNull()
    expect(['a', 'b', 'c']).toContain(result!.id)
  })

  it('exclui templates já usados em recentSlugs', () => {
    const result = pickQuestTemplate(pool, ['water_3l_today', 'workout_today'], 'pro')
    expect(result?.id).toBe('c')
  })

  it('respeita tier_floor: free não vê pro', () => {
    const result = pickQuestTemplate(pool, [], 'free')
    expect(['a', 'b']).toContain(result?.id)
  })

  it('master vê tudo (pro + free)', () => {
    const result = pickQuestTemplate(pool, [], 'master')
    expect(['a', 'b', 'c']).toContain(result!.id)
  })

  it('retorna null quando pool vazio', () => {
    const result = pickQuestTemplate([], [], 'pro')
    expect(result).toBeNull()
  })

  it('quando todos foram recentes, libera o pool de novo (anti-stuck)', () => {
    const result = pickQuestTemplate(pool, ['water_3l_today','workout_today','meals_5_today'], 'pro')
    expect(result).not.toBeNull()
  })
})
