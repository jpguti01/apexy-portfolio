// src/lib/achievements/proof-verifier.ts
import { SupabaseClient } from '@supabase/supabase-js'
import type { ProofType } from '@/types/achievements'
import { computeLevelFromXp } from './level'
import { detectTierPromotion } from './promotion'

interface ProofInput {
  proof_type: ProofType
  photo_url?: string
  checkin_id?: string
  verified_by_doctor_id?: string
}

interface ProofResult {
  granted: boolean
  user_achievement_id: string
  proof_status: 'pending' | 'approved' | 'rejected'
}

const AUTO_APPROVE_TYPES: ProofType[] = ['photo', 'manual_checkin', 'auto']

export async function submitProof(
  supabase: SupabaseClient,
  patientId: string,
  achievementSlug: string,
  input: ProofInput
): Promise<ProofResult> {
  const { data: achievement } = await supabase
    .from('achievements')
    .select('id, slug, xp_reward, requires_proof, proof_type')
    .eq('slug', achievementSlug)
    .single()

  if (!achievement) throw new Error(`Achievement not found: ${achievementSlug}`)

  const proofStatus: 'pending' | 'approved' = AUTO_APPROVE_TYPES.includes(input.proof_type)
    ? 'approved'
    : 'pending'

  const { data: uaRow } = await supabase
    .from('user_achievements')
    .insert({ patient_id: patientId, achievement_id: achievement.id })
    .select('id')
    .single()

  if (!uaRow) throw new Error('Failed to create user_achievement')

  await supabase.from('achievement_proofs').insert({
    user_achievement_id: uaRow.id,
    proof_type: input.proof_type,
    photo_url: input.photo_url ?? null,
    checkin_id: input.checkin_id ?? null,
    verified_by_doctor_id: input.verified_by_doctor_id ?? null,
    status: proofStatus,
    reviewed_at: proofStatus === 'approved' ? new Date().toISOString() : null,
  })

  if (proofStatus === 'approved') {
    const { data: patient } = await supabase
      .from('patients')
      .select('xp, level')
      .eq('id', patientId)
      .single()
    const oldLevel = patient?.level ?? 1
    const newXp = (patient?.xp ?? 0) + achievement.xp_reward
    const newLevel = computeLevelFromXp(newXp)
    await supabase.from('patients').update({ xp: newXp, level: newLevel }).eq('id', patientId)

    // Recompensa atrelada ao achievement (Fase 4)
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
        console.error('[rewards] grant achievement (proof) falhou', err)
      }
    }

    const promotion = detectTierPromotion(oldLevel, newLevel)
    if (promotion) {
      // Recompensas de promoção de tier (Fase 4)
      try {
        const { grantTierPromotionRewards } = await import('@/lib/rewards-engine/tier-rewards')
        await grantTierPromotionRewards(supabase, patientId, promotion.toTier)
      } catch (err) {
        console.error('[rewards] grant tier promotion (proof) falhou', err)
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
  }

  return {
    granted: proofStatus === 'approved',
    user_achievement_id: uaRow.id,
    proof_status: proofStatus,
  }
}
