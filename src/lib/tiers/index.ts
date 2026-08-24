import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export type Tier = 'free' | 'pro' | 'master';

export const TIER_HIERARCHY: Record<Tier, number> = {
  free: 0,
  pro: 1,
  master: 2,
};

export const FEATURES = {
  specialist_nutrition_plan: ['pro', 'master'],
  specialist_workout_plan: ['pro', 'master'],
  unlimited_nutri_chat: ['pro', 'master'],
  specialist_consultation: ['pro', 'master'],
  inperson_consultation: ['master'],
  body_composition_by_doctor: ['pro', 'master'],
  catalog_comment: ['pro', 'master'],
  catalog_tip: ['pro', 'master'],
  catalog_unlimited_add_to_plan: ['pro', 'master'],
  catalog_unlimited_duets: ['pro', 'master'],
  catalog_substitute_official_meal: ['pro', 'master'],
  catalog_substitute_official_workout: ['pro', 'master'],
  catalog_unlimited_comment: ['pro', 'master'],
} as const;

export type Feature = keyof typeof FEATURES;

export function canAccess(tier: Tier, feature: Feature): boolean {
  return (FEATURES[feature] as readonly string[]).includes(tier);
}

export function hasAtLeastTier(userTier: Tier, requiredTier: Tier): boolean {
  return TIER_HIERARCHY[userTier] >= TIER_HIERARCHY[requiredTier];
}

/**
 * Tier efetivo: respeita `subscription_expires_at`. Se a assinatura
 * expirou, retorna 'free' independente do tier salvo no DB.
 *
 * Mitiga B5.2 do review Tema B: paciente pagava Pro 30d e continuava
 * usando features Pro indefinidamente porque `subscription_tier` não
 * regredia automaticamente.
 *
 * Caso de borda: se `expiresAt` é null (perfis legados pre-billing),
 * mantém o tier salvo — assumimos que admin gerenciou manualmente.
 */
export function effectiveTier(
  tier: Tier | null | undefined,
  expiresAt: string | null | undefined,
): Tier {
  const t = (tier ?? 'free') as Tier;
  if (t === 'free') return 'free';
  if (!expiresAt) return t; // legacy / admin-managed: confia no DB
  return new Date(expiresAt) > new Date() ? t : 'free';
}

export async function getCurrentTier(
  supabase: SupabaseClient<Database>
): Promise<Tier> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'free';
  const { data } = await supabase
    .from('patients')
    .select('subscription_tier, subscription_expires_at, profiles!inner(user_id)')
    .eq('profiles.user_id', user.id)
    .maybeSingle();
  return effectiveTier(
    (data?.subscription_tier as Tier | null) ?? null,
    (data as { subscription_expires_at?: string | null } | null)?.subscription_expires_at ?? null,
  );
}

export async function getCurrentDoctorTier(
  supabase: SupabaseClient<Database>
): Promise<Tier> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'free';

  // 2-step (sem `profiles!inner` join) — evita interação RLS sutil. Também
  // permite checar role pra dar override de admin.
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) return 'free';

  // Admin no portal do doctor: tratar como master (acesso total). Sem isso,
  // admin via banner "Plano Free" em /alimentos, /exercicios, etc.
  if (profile.role === 'admin') return 'master';

  const { data } = await supabase
    .from('doctors')
    .select('subscription_tier, subscription_expires_at')
    .eq('profile_id', profile.id)
    .maybeSingle();

  return effectiveTier(
    (data?.subscription_tier as Tier | null) ?? null,
    data?.subscription_expires_at ?? null,
  );
}

export interface LogTierChangeInput {
  patient_id: string;
  from_tier: Tier | null;
  to_tier: Tier;
  reason: 'signup' | 'upgrade' | 'downgrade' | 'admin_manual' | 'expired' | 'legacy_migration';
  actor_profile_id?: string;
  notes?: string;
}

export async function logTierChange(
  supabase: SupabaseClient<Database>,
  input: LogTierChangeInput
): Promise<void> {
  await supabase.from('subscription_events').insert({
    patient_id: input.patient_id,
    from_tier: input.from_tier,
    to_tier: input.to_tier,
    reason: input.reason,
    actor_profile_id: input.actor_profile_id ?? null,
    notes: input.notes ?? null,
  });
}

export interface LogDoctorTierChangeInput {
  doctor_id: string;
  from_tier: Tier | null;
  to_tier: Tier;
  reason: 'signup' | 'upgrade' | 'downgrade' | 'admin_manual' | 'expired' | 'legacy_migration';
  actor_profile_id?: string;
  notes?: string;
}

export async function logDoctorTierChange(
  supabase: SupabaseClient<Database>,
  input: LogDoctorTierChangeInput
): Promise<void> {
  await supabase.from('doctor_subscription_events').insert({
    doctor_id: input.doctor_id,
    from_tier: input.from_tier,
    to_tier: input.to_tier,
    reason: input.reason,
    actor_profile_id: input.actor_profile_id ?? null,
    notes: input.notes ?? null,
  });
}
