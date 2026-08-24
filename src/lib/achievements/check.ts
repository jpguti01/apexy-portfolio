import { SupabaseClient } from '@supabase/supabase-js'
import type { Achievement, AchievementCondition, AchievementCategory } from '@/types/achievements'
import { evaluators } from './conditions'
import { computeLevelFromXp } from './level'
import { detectTierPromotion } from './promotion'

export async function checkAchievements(
  supabase: SupabaseClient,
  patientId: string,
  categories: AchievementCategory[]
): Promise<Achievement[]> {
  const { data: allAchievements } = await supabase
    .from('achievements')
    .select('*')
    .in('category', categories)

  if (!allAchievements || allAchievements.length === 0) return []

  const { data: existing } = await supabase
    .from('user_achievements')
    .select('achievement_id')
    .eq('patient_id', patientId)

  const existingIds = new Set((existing ?? []).map(e => e.achievement_id))
  const pending = allAchievements.filter(a => !existingIds.has(a.id) && !a.requires_proof)

  if (pending.length === 0) return []

  const unlocked: Achievement[] = []

  for (const achievement of pending) {
    const condition = achievement.condition_json as AchievementCondition
    const evaluator = evaluators[condition.type]
    if (!evaluator) continue

    const met = await evaluator(supabase, patientId, Number(condition.value))
    if (!met) continue

    const { error } = await supabase
      .from('user_achievements')
      .insert({
        patient_id: patientId,
        achievement_id: achievement.id,
      })

    if (error) continue

    unlocked.push(achievement as Achievement)

    // Recompensa atrelada (Fase 4): se achievement.reward_json presente,
    // dispara grantReward fire-and-forget. Falha não quebra unlock.
    const rewardJson = (achievement as { reward_json?: unknown }).reward_json
    if (rewardJson) {
      try {
        const { grantReward } = await import('@/lib/rewards-engine/grant')
        await grantReward(supabase, {
          patientId,
          sourceType: 'achievement',
          sourceId: achievement.id,
          payload: rewardJson as import('@/types/achievements').AchievementReward,
        })
      } catch (err) {
        console.error('[rewards] grant achievement falhou', err)
      }
    }
  }

  if (unlocked.length > 0) {
    const totalXp = unlocked.reduce((sum, a) => sum + a.xp_reward, 0)
    const xpToAdd = await applyXpBoost(supabase, patientId, totalXp)

    const { data: patient } = await supabase
      .from('patients')
      .select('xp, level')
      .eq('id', patientId)
      .single()

    const oldLevel = patient?.level ?? 1
    const newXp = (patient?.xp ?? 0) + xpToAdd
    const newLevel = computeLevelFromXp(newXp)

    const { error: xpError } = await supabase
      .from('patients')
      .update({ xp: newXp, level: newLevel })
      .eq('id', patientId)

    if (xpError) {
      console.error('[achievements] failed to persist XP/level', xpError)
    }

    // Detecta promoção de tier e dispara evento Apex.
    const promotion = detectTierPromotion(oldLevel, newLevel)
    if (promotion) {
      // Recompensas de promoção de tier (Fase 4) — fire-and-forget
      try {
        const { grantTierPromotionRewards } = await import('@/lib/rewards-engine/tier-rewards')
        await grantTierPromotionRewards(supabase, patientId, promotion.toTier)
      } catch (err) {
        console.error('[rewards] grant tier promotion falhou', err)
      }

      try {
        const { createApexEvent } = await import('@/lib/apex-proactive/engine')
        const { getCurrentTier } = await import('@/lib/tiers')
        const currentTier = await getCurrentTier(supabase)

        const { data: patientRow } = await supabase
          .from('patients')
          .select('profile_id')
          .eq('id', patientId)
          .maybeSingle()

        const profileId = (patientRow as { profile_id?: string } | null)?.profile_id
        const { data: profile } = profileId
          ? await supabase
              .from('profiles')
              .select('name')
              .eq('id', profileId)
              .maybeSingle()
          : { data: null as { name: string | null } | null }

        const profileName = (profile as { name?: string | null } | null)?.name ?? 'voce'

        await createApexEvent(supabase, {
          patientId,
          profileName,
          tier: currentTier,
          triggerType: 'tier_promoted',
          payload: {
            fromTier: promotion.fromTier,
            toTier: promotion.toTier,
            atLevel: promotion.atLevel,
          },
        })
      } catch (err) {
        console.error('[apex-proativo] tier promotion hook falhou', err)
      }
    }

    // apex-proativo: dispara achievement_unlocked e streak_milestone para cada
    // conquista nova. Isolado em try/catch para nunca quebrar o flow de
    // achievements se o engine falhar.
    try {
      const { createApexEvent } = await import('@/lib/apex-proactive/engine')
      const { getCurrentTier } = await import('@/lib/tiers')

      const { data: patientRow } = await supabase
        .from('patients')
        .select('profile_id')
        .eq('id', patientId)
        .maybeSingle()

      const profileId = (patientRow as { profile_id?: string } | null)?.profile_id
      const { data: profile } = profileId
        ? await supabase
            .from('profiles')
            .select('name')
            .eq('id', profileId)
            .maybeSingle()
        : { data: null as { name: string | null } | null }

      const tier = await getCurrentTier(supabase)
      const profileName = (profile as { name?: string | null } | null)?.name ?? 'voce'

      for (const achievement of unlocked) {
        await createApexEvent(supabase, {
          patientId,
          profileName,
          tier,
          triggerType: 'achievement_unlocked',
          payload: {
            title: achievement.title ?? achievement.slug ?? 'Conquista',
            description: achievement.description ?? '',
          },
        })

        const slug = achievement.slug ?? ''
        if (typeof slug === 'string' && slug.startsWith('streak_')) {
          const n = parseInt(slug.split('_')[1] ?? '0', 10)
          if ([7, 30, 90].includes(n)) {
            await createApexEvent(supabase, {
              patientId,
              profileName,
              tier,
              triggerType: 'streak_milestone',
              payload: { streakCount: n },
            })
          }
        }
      }
    } catch (err) {
      console.error('[apex-proativo] achievement hook falhou', err)
    }
  }

  return unlocked
}

async function applyXpBoost(
  supabase: SupabaseClient,
  patientId: string,
  baseXp: number
): Promise<number> {
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

  const { data: recentShare } = await supabase
    .from('user_achievements')
    .select('unlocked_at')
    .eq('patient_id', patientId)
    .eq('shared', true)
    .gte('unlocked_at', twentyFourHoursAgo)
    .limit(1)
    .maybeSingle()

  return recentShare ? baseXp * 2 : baseXp
}
