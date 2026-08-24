// src/lib/achievements/new-conditions.test.ts
import { describe, it, expect, vi } from 'vitest'
import {
  xpThreshold,
  levelThreshold,
  bodyCompositionCount,
  onboardingCompleted,
  bodyFatDrop,
  appointmentsConfirmed,
  subscriptionTier,
  accountAgeDays,
  morningCheckin,
  postSaveCount,
  commentCount,
  followCreatorCount,
  apexMessageCount,
  apexLateNight,
  wearableSynced,
  wearableStepsStreak,
  wearableSleepStreak,
  labExamCount,
  tokensSpentCount,
  tokensGrandprize,
  bookingCount,
  bookingReviewCount,
  pwaInstalled,
  whatsappInviteSent,
  postPublishedCount,
} from './new-conditions'

function makeSupabase(responses: Record<string, unknown>) {
  return {
    from: vi.fn((table: string) => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve(responses[`${table}:single`] ?? { data: null })),
          maybeSingle: vi.fn(() => Promise.resolve(responses[`${table}:maybeSingle`] ?? { data: null })),
        })),
      })),
    })),
  } as never
}

describe('xpThreshold', () => {
  it('retorna true quando xp do paciente >= valor', async () => {
    const supabase = makeSupabase({ 'patients:single': { data: { xp: 5000 } } })
    expect(await xpThreshold(supabase, 'p1', 5000)).toBe(true)
    expect(await xpThreshold(supabase, 'p1', 4999)).toBe(true)
  })
  it('retorna false quando xp < valor', async () => {
    const supabase = makeSupabase({ 'patients:single': { data: { xp: 100 } } })
    expect(await xpThreshold(supabase, 'p1', 5000)).toBe(false)
  })
  it('retorna false quando paciente nao existe', async () => {
    const supabase = makeSupabase({})
    expect(await xpThreshold(supabase, 'p1', 100)).toBe(false)
  })
})

describe('levelThreshold', () => {
  it('retorna true quando level >= valor', async () => {
    const supabase = makeSupabase({ 'patients:single': { data: { level: 50 } } })
    expect(await levelThreshold(supabase, 'p1', 50)).toBe(true)
  })
  it('retorna false quando level < valor', async () => {
    const supabase = makeSupabase({ 'patients:single': { data: { level: 10 } } })
    expect(await levelThreshold(supabase, 'p1', 50)).toBe(false)
  })
})

describe('bodyCompositionCount', () => {
  it('conta registros de body_compositions do paciente', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ count: 15 })),
        })),
      })),
    } as never
    expect(await bodyCompositionCount(supabase, 'p1', 10)).toBe(true)
    expect(await bodyCompositionCount(supabase, 'p1', 20)).toBe(false)
  })
})

describe('onboardingCompleted', () => {
  it('retorna true quando onboarding_completed_at nao eh null', async () => {
    const supabase = makeSupabase({
      'patients:single': { data: { onboarding_completed_at: '2026-04-01' } },
    })
    expect(await onboardingCompleted(supabase, 'p1', 1)).toBe(true)
  })
  it('retorna false quando onboarding_completed_at eh null', async () => {
    const supabase = makeSupabase({
      'patients:single': { data: { onboarding_completed_at: null } },
    })
    expect(await onboardingCompleted(supabase, 'p1', 1)).toBe(false)
  })
})

describe('bodyFatDrop', () => {
  it('retorna true quando queda de body_fat_pct >= valor', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            not: vi.fn(() => ({
              order: vi.fn((col: string, opts: { ascending: boolean }) => ({
                limit: vi.fn(() => ({
                  maybeSingle: vi.fn(() => Promise.resolve({
                    data: { body_fat_pct: opts.ascending ? 30 : 25 },
                  })),
                })),
              })),
            })),
          })),
        })),
      })),
    } as never
    expect(await bodyFatDrop(supabase, 'p1', 3)).toBe(true)
    expect(await bodyFatDrop(supabase, 'p1', 10)).toBe(false)
  })
})

describe('appointmentsConfirmed', () => {
  it('conta appointments confirmed do paciente', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ count: 7 })),
          })),
        })),
      })),
    } as never
    expect(await appointmentsConfirmed(supabase, 'p1', 5)).toBe(true)
    expect(await appointmentsConfirmed(supabase, 'p1', 10)).toBe(false)
  })
})

describe('subscriptionTier', () => {
  it('retorna true quando tier atual esta no nivel requerido ou superior', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: { subscription_tier: 'pro' } })),
          })),
        })),
      })),
    } as never
    expect(await subscriptionTier(supabase, 'p1', 'pro' as never)).toBe(true)
    expect(await subscriptionTier(supabase, 'p1', 'free' as never)).toBe(true)
    expect(await subscriptionTier(supabase, 'p1', 'master' as never)).toBe(false)
  })
})

describe('accountAgeDays', () => {
  it('retorna true quando conta tem idade >= valor em dias', async () => {
    const oneYearAgo = new Date(Date.now() - 400 * 86400_000).toISOString()
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: { created_at: oneYearAgo } })),
          })),
        })),
      })),
    } as never
    expect(await accountAgeDays(supabase, 'p1', 365)).toBe(true)
    expect(await accountAgeDays(supabase, 'p1', 500)).toBe(false)
  })
})

describe('morningCheckin', () => {
  it('retorna true quando existe ao menos 1 checkin antes das 8am', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({
            data: [{ created_at: '2026-04-20T06:30:00Z' }],
          })),
        })),
      })),
    } as never
    expect(await morningCheckin(supabase, 'p1', 1)).toBe(true)
  })
  it('retorna false quando nao ha checkin matinal', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({
            data: [{ created_at: '2026-04-20T14:00:00Z' }],
          })),
        })),
      })),
    } as never
    expect(await morningCheckin(supabase, 'p1', 1)).toBe(false)
  })
})

// ---- Fase 3 new handlers ----

describe('postSaveCount', () => {
  it('retorna true quando user tem saves suficientes em content_interactions', async () => {
    // Simula: patients → profile_id, profiles → user_id, content_interactions count
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === 'patients') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(() => Promise.resolve({ data: { profile_id: 'prof1' } })),
              })),
            })),
          }
        }
        if (table === 'profiles') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(() => Promise.resolve({ data: { user_id: 'user1' } })),
              })),
            })),
          }
        }
        // content_interactions
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              eq: vi.fn(() => Promise.resolve({ count: 5 })),
            })),
          })),
        }
      }),
    } as never
    expect(await postSaveCount(supabase, 'p1', 5)).toBe(true)
    expect(await postSaveCount(supabase, 'p1', 10)).toBe(false)
  })

  it('retorna false quando patient nao tem profile_id', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn(() => Promise.resolve({ data: null })),
          })),
        })),
      })),
    } as never
    expect(await postSaveCount(supabase, 'p1', 1)).toBe(false)
  })
})

describe('commentCount', () => {
  it('retorna true quando usuario tem comentarios suficientes via profile_id', async () => {
    // content_comments usa profile_id — precisa resolver patient → profile_id
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === 'patients') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(() => Promise.resolve({ data: { profile_id: 'prof1' } })),
              })),
            })),
          }
        }
        // content_comments
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ count: 8 })),
          })),
        }
      }),
    } as never
    expect(await commentCount(supabase, 'p1', 5)).toBe(true)
    expect(await commentCount(supabase, 'p1', 10)).toBe(false)
  })
})

describe('followCreatorCount', () => {
  it('retorna true quando usuario segue criadores suficientes via follower_profile_id', async () => {
    // creator_follows usa follower_profile_id — precisa resolver patient → profile_id
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === 'patients') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(() => Promise.resolve({ data: { profile_id: 'prof1' } })),
              })),
            })),
          }
        }
        // creator_follows
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ count: 3 })),
          })),
        }
      }),
    } as never
    expect(await followCreatorCount(supabase, 'p1', 3)).toBe(true)
    expect(await followCreatorCount(supabase, 'p1', 5)).toBe(false)
  })
})

describe('apexMessageCount', () => {
  it('retorna true quando usuario enviou mensagens suficientes pra IA', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ count: 20 })),
          })),
        })),
      })),
    } as never
    expect(await apexMessageCount(supabase, 'p1', 10)).toBe(true)
    expect(await apexMessageCount(supabase, 'p1', 25)).toBe(false)
  })
})

describe('apexLateNight', () => {
  it('retorna true quando usuario enviou mensagem entre 2h-5h UTC', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              limit: vi.fn(() => Promise.resolve({
                data: [
                  { created_at: '2026-04-20T03:15:00Z' }, // 3h UTC — late night
                  { created_at: '2026-04-20T14:00:00Z' },
                ],
              })),
            })),
          })),
        })),
      })),
    } as never
    expect(await apexLateNight(supabase, 'p1', 1)).toBe(true)
  })

  it('retorna false quando nenhuma mensagem foi enviada de madrugada', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              limit: vi.fn(() => Promise.resolve({
                data: [
                  { created_at: '2026-04-20T10:00:00Z' },
                  { created_at: '2026-04-20T22:00:00Z' },
                ],
              })),
            })),
          })),
        })),
      })),
    } as never
    expect(await apexLateNight(supabase, 'p1', 1)).toBe(false)
  })
})

describe('wearableSynced', () => {
  it('retorna true quando patient tem junction_user_id', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn(() => Promise.resolve({ data: { junction_user_id: 'junc123' } })),
          })),
        })),
      })),
    } as never
    expect(await wearableSynced(supabase, 'p1', 1)).toBe(true)
  })

  it('retorna false quando patient nao tem junction_user_id', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn(() => Promise.resolve({ data: { junction_user_id: null } })),
          })),
        })),
      })),
    } as never
    expect(await wearableSynced(supabase, 'p1', 1)).toBe(false)
  })
})

describe('wearableStepsStreak', () => {
  it('retorna false (stub — vitals_daily nao existe ainda)', async () => {
    const supabase = {} as never
    expect(await wearableStepsStreak(supabase, 'p1', 7)).toBe(false)
  })
})

describe('wearableSleepStreak', () => {
  it('retorna false (stub — vitals_daily nao existe ainda)', async () => {
    const supabase = {} as never
    expect(await wearableSleepStreak(supabase, 'p1', 7)).toBe(false)
  })
})

describe('labExamCount', () => {
  it('retorna true quando patient tem exames suficientes', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ count: 4 })),
        })),
      })),
    } as never
    expect(await labExamCount(supabase, 'p1', 3)).toBe(true)
    expect(await labExamCount(supabase, 'p1', 5)).toBe(false)
  })
})

describe('tokensSpentCount', () => {
  it('retorna true quando patient tem transacoes de gasto (delta < 0) suficientes', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            lt: vi.fn(() => Promise.resolve({ count: 6 })),
          })),
        })),
      })),
    } as never
    expect(await tokensSpentCount(supabase, 'p1', 5)).toBe(true)
    expect(await tokensSpentCount(supabase, 'p1', 10)).toBe(false)
  })
})

describe('tokensGrandprize', () => {
  it('retorna false (stub — token_grandprizes nao existe ainda)', async () => {
    const supabase = {} as never
    expect(await tokensGrandprize(supabase, 'p1', 1)).toBe(false)
  })
})

describe('bookingCount', () => {
  it('retorna true quando patient tem consultas confirmadas suficientes', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            eq: vi.fn(() => Promise.resolve({ count: 3 })),
          })),
        })),
      })),
    } as never
    expect(await bookingCount(supabase, 'p1', 3)).toBe(true)
    expect(await bookingCount(supabase, 'p1', 5)).toBe(false)
  })
})

describe('bookingReviewCount', () => {
  it('retorna true quando patient tem avaliacoes suficientes', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ count: 2 })),
        })),
      })),
    } as never
    expect(await bookingReviewCount(supabase, 'p1', 1)).toBe(true)
    expect(await bookingReviewCount(supabase, 'p1', 5)).toBe(false)
  })
})

describe('pwaInstalled', () => {
  it('retorna false (stub — profiles.pwa_installed_at nao existe ainda)', async () => {
    const supabase = {} as never
    expect(await pwaInstalled(supabase, 'p1', 1)).toBe(false)
  })
})

describe('whatsappInviteSent', () => {
  it('retorna true quando patient tem convites suficientes em referrals', async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ count: 2 })),
        })),
      })),
    } as never
    expect(await whatsappInviteSent(supabase, 'p1', 2)).toBe(true)
    expect(await whatsappInviteSent(supabase, 'p1', 5)).toBe(false)
  })
})

describe('postPublishedCount', () => {
  it('retorna false (stub — content_items usa creator_id via profiles, nao patient_id direto)', async () => {
    const supabase = {} as never
    expect(await postPublishedCount(supabase, 'p1', 1)).toBe(false)
  })
})
