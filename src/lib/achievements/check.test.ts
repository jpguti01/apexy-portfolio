import { describe, it, expect, vi } from 'vitest'
import { checkAchievements } from './check'

describe('checkAchievements - requires_proof', () => {
  it('nao concede conquista com requires_proof=true mesmo com condicao satisfeita', async () => {
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === 'achievements') {
          return {
            select: vi.fn(() => ({
              in: vi.fn(() => Promise.resolve({
                data: [{
                  id: 'a1', slug: 'lost_5kg', category: 'body',
                  requires_proof: true, proof_type: 'doctor_measured',
                  xp_reward: 50, condition_json: { type: 'weight_loss', value: 5 },
                }],
              })),
            })),
          }
        }
        if (table === 'user_achievements') {
          return {
            select: vi.fn(() => ({ eq: vi.fn(() => Promise.resolve({ data: [] })) })),
            insert: vi.fn(() => Promise.resolve({ error: null })),
          }
        }
        return {} as never
      }),
    } as never

    const unlocked = await checkAchievements(supabase, 'p1', ['body'])
    expect(unlocked).toEqual([])
  })
})
