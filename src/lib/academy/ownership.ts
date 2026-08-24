import type { SupabaseClient } from '@supabase/supabase-js';
import { untyped } from '@/lib/supabase/untyped';

/**
 * Resolve o doctor_id do usuário autenticado, ou null se não for doctor.
 * Admin retorna null aqui (deve ser tratado separadamente via role check).
 */
export async function resolveCurrentDoctorId(
  supabase: SupabaseClient,
  userId: string
): Promise<string | null> {
  const sbAny = untyped(supabase);
  const profRes = await sbAny.from('profiles').select('id').eq('user_id', userId).maybeSingle();
  const profile = profRes.data as { id: string } | null;
  if (!profile) return null;
  const docRes = await sbAny.from('doctors').select('id').eq('profile_id', profile.id).maybeSingle();
  const doctor = docRes.data as { id: string } | null;
  return doctor?.id ?? null;
}

export type TutorialOwnershipCheck =
  | { ok: true }
  | { ok: false; status: number; error: string };

/**
 * Verifica se o requester (role + doctorId) tem direito de modificar o tutorial.
 * - admin: sempre ok
 * - doctor com doctor_id == tutorial.doctor_id: ok
 * - doctor com doctor_id != tutorial.doctor_id: 403
 * - tutorial sem doctor_id (legacy/orphan): só admin (403 pra doctor)
 */
export function checkTutorialOwnership(args: {
  role: string;
  currentDoctorId: string | null;
  tutorialDoctorId: string | null;
}): TutorialOwnershipCheck {
  if (args.role === 'admin') return { ok: true };
  if (args.role !== 'doctor') return { ok: false, status: 403, error: 'forbidden' };
  if (!args.currentDoctorId) return { ok: false, status: 403, error: 'no_doctor_record' };
  if (!args.tutorialDoctorId) {
    // Orphan/legacy tutorial — só admin pode editar
    return { ok: false, status: 403, error: 'tutorial_has_no_owner' };
  }
  if (args.tutorialDoctorId !== args.currentDoctorId) {
    return { ok: false, status: 403, error: 'not_tutorial_owner' };
  }
  return { ok: true };
}

/**
 * Tier hierarchy helper pra access gating.
 * free < pro < master
 */
const TIER_RANK: Record<string, number> = { free: 0, pro: 1, master: 2 };

export function userHasRequiredTier(
  userTier: string | null | undefined,
  requiredTier: 'free' | 'pro' | 'master'
): boolean {
  const userRank = TIER_RANK[userTier ?? 'free'] ?? 0;
  const reqRank = TIER_RANK[requiredTier] ?? 0;
  return userRank >= reqRank;
}

/**
 * Lê o subscription_tier do usuário (patient ou doctor) baseado no profile.
 * Admin sempre retorna 'master'. Patient sem subscription = 'free'.
 */
export async function resolveCurrentUserTier(
  supabase: SupabaseClient,
  profileId: string,
  role: string
): Promise<'free' | 'pro' | 'master'> {
  if (role === 'admin') return 'master';
  const sbAny = untyped(supabase);
  if (role === 'doctor') {
    const docRes = await sbAny
      .from('doctors')
      .select('subscription_tier')
      .eq('profile_id', profileId)
      .maybeSingle();
    const t = (docRes.data as { subscription_tier?: string } | null)?.subscription_tier;
    return (t === 'pro' || t === 'master') ? t : 'free';
  }
  if (role === 'patient') {
    const patRes = await sbAny
      .from('patients')
      .select('subscription_tier')
      .eq('profile_id', profileId)
      .maybeSingle();
    const t = (patRes.data as { subscription_tier?: string } | null)?.subscription_tier;
    return (t === 'pro' || t === 'master') ? t : 'free';
  }
  return 'free';
}
