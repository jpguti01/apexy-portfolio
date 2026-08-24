import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Estende patients.subscription_expires_at por N dias.
 * Idempotência via grantReward (caller insere em patient_rewards primeiro).
 * Sempre estende a partir de MAX(now, current_expiry) — não soma direto.
 */
export async function applyProDays(
  supabase: SupabaseClient,
  patientId: string,
  days: number,
): Promise<void> {
  const { data: patient } = await supabase
    .from('patients')
    .select('subscription_expires_at')
    .eq('id', patientId)
    .single()

  const now = new Date()
  const currentExpiry = patient?.subscription_expires_at
    ? new Date(patient.subscription_expires_at)
    : now
  const baseTime = currentExpiry > now ? currentExpiry : now
  const newExpiry = new Date(baseTime.getTime() + days * 24 * 60 * 60 * 1000)

  await supabase
    .from('patients')
    .update({ subscription_expires_at: newExpiry.toISOString() })
    .eq('id', patientId)
}

/**
 * Credita N tokens IA em patients.tokens_balance + log em token_transactions.
 */
export async function applyTokens(
  supabase: SupabaseClient,
  patientId: string,
  amount: number,
  reason: string,
  sourceId: string,
): Promise<void> {
  const { data: patient } = await supabase
    .from('patients')
    .select('tokens_balance')
    .eq('id', patientId)
    .single()

  const newBalance = (patient?.tokens_balance ?? 0) + amount
  await supabase
    .from('patients')
    .update({ tokens_balance: newBalance })
    .eq('id', patientId)

  await supabase.from('token_transactions').insert({
    patient_id: patientId,
    delta: amount,
    reason,
    source_kind: 'achievement_reward',
    source_id: sourceId,
  })
}

/**
 * Adiciona cosmeticId em profiles.unlocked_cosmetics (jsonb array).
 * Idempotente — não duplica.
 */
export async function applyCosmetic(
  supabase: SupabaseClient,
  patientId: string,
  cosmeticId: string,
): Promise<void> {
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .single()
  if (!patient?.profile_id) return

  const { data: profile } = await supabase
    .from('profiles')
    .select('unlocked_cosmetics')
    .eq('id', patient.profile_id)
    .single()

  const current = (profile?.unlocked_cosmetics as string[] | null) ?? []
  if (current.includes(cosmeticId)) return

  await supabase
    .from('profiles')
    .update({ unlocked_cosmetics: [...current, cosmeticId] })
    .eq('id', patient.profile_id)
}

/**
 * Adiciona badgeId em profiles.public_badges (jsonb array).
 * Idempotente.
 */
export async function applyPublicBadge(
  supabase: SupabaseClient,
  patientId: string,
  badgeId: string,
): Promise<void> {
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .single()
  if (!patient?.profile_id) return

  const { data: profile } = await supabase
    .from('profiles')
    .select('public_badges')
    .eq('id', patient.profile_id)
    .single()

  const current = (profile?.public_badges as string[] | null) ?? []
  if (current.includes(badgeId)) return

  await supabase
    .from('profiles')
    .update({ public_badges: [...current, badgeId] })
    .eq('id', patient.profile_id)
}

/**
 * Gera cupom único em `coupons` table com discount percentual.
 * Retorna o code pra persistir em patient_rewards.external_ref.
 */
export async function applyCoupon(
  supabase: SupabaseClient,
  patientId: string,
  percentage: number,
  validDays: number,
  notes: string,
): Promise<string> {
  const code = generateCouponCode(percentage)
  const expiresAt = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString()

  await supabase.from('coupons').insert({
    code,
    discount_type: 'percentage',
    discount_value: percentage,
    expires_at: expiresAt,
    starts_at: new Date().toISOString(),
    active: true,
    max_uses: 1,
    per_user_limit: 1,
    applies_to_audience: ['patient'],
    applies_to_tiers: ['free', 'pro', 'master'],
    notes,
  })

  return code
}

function generateCouponCode(percentage: number): string {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `APEX${percentage}-${random}`
}
