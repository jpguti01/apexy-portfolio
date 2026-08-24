import type { SupabaseClient } from '@supabase/supabase-js'
import type { AchievementReward } from '@/types/achievements'
import {
  applyProDays,
  applyTokens,
  applyCosmetic,
  applyPublicBadge,
  applyCoupon,
} from './handlers'

export type GrantSourceType = 'achievement' | 'tier_promotion' | 'manual_admin'

export interface GrantArgs {
  patientId: string
  sourceType: GrantSourceType
  /** Para achievement: achievement.id. Para tier_promotion: `${tier}:${slot}`. */
  sourceId: string
  payload: AchievementReward
}

export interface GrantResult {
  status: 'granted' | 'skipped' | 'failed' | 'pending'
  rewardId?: string
  error?: string
}

/**
 * Engine de concessão de recompensas. Idempotente via constraint UNIQUE
 * em patient_rewards(patient_id, source_type, source_id) — re-grant da
 * mesma source retorna 'skipped' silently.
 *
 * Para `physical`, persiste com status='pending' e NÃO aplica side-effect
 * (Fase 5 implementa workflow de envio).
 *
 * Para `bundle`, aplica recursivamente cada item com sourceId derivado.
 *
 * Falha em handler → status='failed' + log; não propaga exception.
 */
export async function grantReward(
  supabase: SupabaseClient,
  args: GrantArgs,
): Promise<GrantResult> {
  const { patientId, sourceType, sourceId, payload } = args

  if (payload.type === 'bundle') {
    if (!payload.items || payload.items.length === 0) {
      return { status: 'failed', error: 'bundle sem items' }
    }
    let lastResult: GrantResult = { status: 'granted' }
    for (let i = 0; i < payload.items.length; i++) {
      const result = await grantReward(supabase, {
        patientId,
        sourceType,
        sourceId: `${sourceId}:bundle:${i}`,
        payload: payload.items[i],
      })
      if (result.status === 'failed') lastResult = result
    }
    return lastResult
  }

  const isPhysical = payload.type === 'physical'
  const initialStatus = isPhysical ? 'pending' : 'granted'

  const { data: rewardRow, error: insertError } = await supabase
    .from('patient_rewards')
    .insert({
      patient_id: patientId,
      source_type: sourceType,
      source_id: sourceId,
      reward_type: payload.type,
      reward_payload: payload as unknown as Record<string, unknown>,
      status: initialStatus,
      granted_at: isPhysical ? null : new Date().toISOString(),
    })
    .select('id')
    .single()

  if (insertError?.code === '23505') {
    return { status: 'skipped' }
  }
  if (insertError || !rewardRow) {
    return { status: 'failed', error: insertError?.message ?? 'patient_rewards insert falhou' }
  }

  if (isPhysical) {
    return { status: 'pending', rewardId: rewardRow.id }
  }

  try {
    switch (payload.type) {
      case 'pro_days':
        await applyProDays(supabase, patientId, payload.value ?? 0)
        break
      case 'tokens':
        await applyTokens(
          supabase,
          patientId,
          payload.value ?? 0,
          `Recompensa: ${sourceType} ${sourceId}`,
          rewardRow.id,
        )
        break
      case 'cosmetic':
        if (payload.id) await applyCosmetic(supabase, patientId, payload.id)
        break
      case 'public_badge':
        if (payload.id) await applyPublicBadge(supabase, patientId, payload.id)
        break
      case 'coupon': {
        const code = await applyCoupon(
          supabase,
          patientId,
          payload.percentage ?? 0,
          payload.valid_days ?? 60,
          `Apex Achievement: ${sourceType} ${sourceId}`,
        )
        await supabase
          .from('patient_rewards')
          .update({ external_ref: code, expires_at: new Date(Date.now() + (payload.valid_days ?? 60) * 86400000).toISOString() })
          .eq('id', rewardRow.id)
        break
      }
    }

    return { status: 'granted', rewardId: rewardRow.id }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'handler falhou'
    await supabase
      .from('patient_rewards')
      .update({ status: 'failed', notes: errorMsg })
      .eq('id', rewardRow.id)
    return { status: 'failed', rewardId: rewardRow.id, error: errorMsg }
  }
}
