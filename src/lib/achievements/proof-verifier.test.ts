// src/lib/achievements/proof-verifier.test.ts
import { describe, it, expect, vi } from 'vitest'
import { submitProof } from './proof-verifier'

describe('submitProof - photo auto-aprovado', () => {
  it('cria user_achievement + achievement_proof approved e concede XP', async () => {
    const inserts: Record<string, unknown[]> = { user_achievements: [], achievement_proofs: [] }
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === 'achievements') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => Promise.resolve({ data: {
                  id: 'a1', slug: 'first_progress_photo', xp_reward: 10,
                  requires_proof: true, proof_type: 'photo',
                }})),
              })),
            })),
          }
        }
        if (table === 'user_achievements') {
          return {
            insert: vi.fn((row) => {
              inserts.user_achievements.push(row)
              return { select: vi.fn(() => ({ single: vi.fn(() => Promise.resolve({ data: { id: 'ua1' } })) })) }
            }),
          }
        }
        if (table === 'achievement_proofs') {
          return {
            insert: vi.fn((row) => {
              inserts.achievement_proofs.push(row)
              return Promise.resolve({ error: null })
            }),
          }
        }
        if (table === 'patients') {
          return {
            select: vi.fn(() => ({ eq: vi.fn(() => ({ single: vi.fn(() => Promise.resolve({ data: { xp: 90 } })) })) })),
            update: vi.fn(() => ({ eq: vi.fn(() => Promise.resolve({ error: null })) })),
          }
        }
        return {} as never
      }),
    } as never

    const result = await submitProof(supabase, 'p1', 'first_progress_photo', {
      proof_type: 'photo',
      photo_url: 'https://example.com/x.jpg',
    })
    expect(result.granted).toBe(true)
    expect(inserts.user_achievements).toHaveLength(1)
    expect(inserts.achievement_proofs).toHaveLength(1)
    expect((inserts.achievement_proofs[0] as { status: string }).status).toBe('approved')
  })
})

describe('submitProof - doctor_measured cria pending', () => {
  it('cria proof com status pending quando proof_type=doctor_measured', async () => {
    const inserts: Record<string, unknown[]> = { achievement_proofs: [] }
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === 'achievements') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => Promise.resolve({ data: {
                  id: 'a1', slug: 'lost_5kg', xp_reward: 50,
                  requires_proof: true, proof_type: 'doctor_measured',
                }})),
              })),
            })),
          }
        }
        if (table === 'user_achievements') {
          return {
            insert: vi.fn(() => ({ select: vi.fn(() => ({ single: vi.fn(() => Promise.resolve({ data: { id: 'ua1' } })) })) })),
          }
        }
        if (table === 'achievement_proofs') {
          return {
            insert: vi.fn((row) => {
              inserts.achievement_proofs.push(row)
              return Promise.resolve({ error: null })
            }),
          }
        }
        return {} as never
      }),
    } as never

    const result = await submitProof(supabase, 'p1', 'lost_5kg', { proof_type: 'doctor_measured' })
    expect(result.granted).toBe(false)
    expect((inserts.achievement_proofs[0] as { status: string }).status).toBe('pending')
  })
})
