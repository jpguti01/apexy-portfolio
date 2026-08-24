import type { SupabaseClient } from '@supabase/supabase-js'
import type { AchievementTier } from '@/lib/achievements/tiers'
import type { AchievementReward } from '@/types/achievements'
import { grantReward } from './grant'

/**
 * Pacotes de recompensa por rank. A escala nova usa ranks com personalidade
 * propria da Apexy, sem depender dos nomes antigos de tier.
 */
export const TIER_PROMOTION_REWARDS: Record<AchievementTier, AchievementReward[]> = {
  bronze: [
    { type: 'pro_days', value: 3 },
    { type: 'cosmetic', id: 'frame_bronze_foundation' },
  ],
  prata: [
    { type: 'coupon', percentage: 10, valid_days: 60 },
    { type: 'tokens', value: 30 },
    { type: 'cosmetic', id: 'trail_prata_motion' },
  ],
  ouro: [
    { type: 'pro_days', value: 7 },
    { type: 'tokens', value: 100 },
    { type: 'cosmetic', id: 'accent_ouro_consciente' },
  ],
  platina: [
    { type: 'coupon', percentage: 15, valid_days: 90 },
    { type: 'cosmetic', id: 'frame_platina_resiliencia' },
    { type: 'public_badge', id: 'rank_platina' },
  ],
  diamante: [
    { type: 'physical', sku: 'apex-bottle-diamond-v1' },
    { type: 'pro_days', value: 14 },
    { type: 'tokens', value: 250 },
    { type: 'cosmetic', id: 'accent_diamante_comunidade' },
  ],
  elite: [
    { type: 'pro_days', value: 21 },
    { type: 'tokens', value: 350 },
    { type: 'cosmetic', id: 'aura_elite_clarity' },
    { type: 'public_badge', id: 'rank_elite' },
  ],
  lenda: [
    { type: 'physical', sku: 'apex-band-legend-v1' },
    { type: 'pro_days', value: 30 },
    { type: 'tokens', value: 500 },
    { type: 'cosmetic', id: 'frame_lenda_ancestral' },
    { type: 'public_badge', id: 'rank_lenda' },
  ],
  surreal: [
    { type: 'physical', sku: 'apex-kit-surreal-v1' },
    { type: 'pro_days', value: 45 },
    { type: 'public_badge', id: 'rank_surreal' },
    { type: 'cosmetic', id: 'frame_surreal_holistic' },
    { type: 'coupon', percentage: 50, valid_days: 90 },
  ],
}

/**
 * Concede todos os rewards atrelados ao tier alcancado.
 * Idempotente via grantReward: sourceId unico por slot.
 */
export async function grantTierPromotionRewards(
  supabase: SupabaseClient,
  patientId: string,
  toTier: AchievementTier,
): Promise<void> {
  const rewards = TIER_PROMOTION_REWARDS[toTier] ?? []
  for (let i = 0; i < rewards.length; i++) {
    await grantReward(supabase, {
      patientId,
      sourceType: 'tier_promotion',
      sourceId: `${toTier}:${i}`,
      payload: rewards[i],
    })
  }
}
