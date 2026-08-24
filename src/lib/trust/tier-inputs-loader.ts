// src/lib/trust/tier-inputs-loader.ts
//
// Carrega DoctorInputs agregando dados das tabelas existentes (pré-M9).
//
// Nomes adaptados ao schema REAL (auditado em 2026-05-07):
// - reviews vivem em `doctor_reviews` (não appointment_reviews); FK direta
//   por doctor_id; rating é `stars`; filtro por status='published'
// - portfólio vive em `doctor_portfolio` (não marketplace_videos); status='published'
// - preço vem de `doctor_plans.price_brl_cents` (não doctors.consultation_price)
// - conselho profissional é `doctors.crn` (cobre CRN/CRM/CREF — campo único)
// - PIX é `doctors.payout_pix_key`
// - Academy usa tutorials/tutorial_views e conta conclusões essenciais publicadas
// - resposta média usa contatos de leads de matchmaking nos últimos 30 dias

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type { DoctorInputs } from './types';

export async function loadDoctorInputs(
  supabase: SupabaseClient<Database>,
  doctorId: string,
): Promise<DoctorInputs> {
  // 1. Doctor + profile
  const { data: doctor, error: docErr } = await supabase
    .from('doctors')
    .select(
      `
      id,
      crn,
      specialty,
      payout_pix_key,
      profile:profiles!inner (
        id,
        cpf,
        avatar_url,
        bio,
        tutorial_completed_at
      )
    `,
    )
    .eq('id', doctorId)
    .single();

  if (docErr || !doctor) {
    throw new Error(
      `Doctor ${doctorId} not found: ${docErr?.message ?? 'no row'}`,
    );
  }

  // Supabase pode retornar profile como objeto ou array dependendo da inferência —
  // normalizamos defensivamente.
  const rawProfile = (doctor as { profile: unknown }).profile;
  const profile = (Array.isArray(rawProfile) ? rawProfile[0] : rawProfile) as
    | {
        id: string;
        cpf: string | null;
        avatar_url: string | null;
        bio: string | null;
        tutorial_completed_at: string | null;
      }
    | null;

  // 2. Consultas — total confirmadas + cancellation rate 90d
  // Split em 2 queries pra evitar full table scan: count agregado no servidor +
  // janela de 90d só com `status` pra calcular cancellation rate.
  const since90dIso = new Date(Date.now() - 90 * 86_400_000).toISOString();

  const { count: confirmedCount } = await supabase
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .eq('doctor_id', doctorId)
    .eq('status', 'confirmed');
  const confirmed = confirmedCount ?? 0;

  const { data: appts90 } = await supabase
    .from('appointments')
    .select('status')
    .eq('doctor_id', doctorId)
    .gte('created_at', since90dIso);

  const last90 = (appts90 ?? []) as Array<{ status: string }>;
  const cancelled90 = last90.filter((a) => a.status === 'cancelled').length;
  const cancellation90 = last90.length > 0 ? cancelled90 / last90.length : 0;

  // 3. Reviews publicadas (count + média via `stars`)
  const { data: reviews } = await supabase
    .from('doctor_reviews')
    .select('stars')
    .eq('doctor_id', doctorId)
    .eq('status', 'published');

  const reviewsList = (reviews ?? []) as Array<{ stars: number }>;
  const reviewsCount = reviewsList.length;
  const reviewsAvg =
    reviewsCount > 0
      ? reviewsList.reduce((s, r) => s + r.stars, 0) / reviewsCount
      : 0;

  // 4. Slots ativos (futuros não filtramos aqui — semantic = "tem agenda aberta")
  const { count: activeSlotsCount } = await supabase
    .from('available_slots')
    .select('id', { count: 'exact', head: true })
    .eq('doctor_id', doctorId)
    .eq('is_available', true);

  // 5. Portfólio publicado (>=1 item com status='published')
  let hasPortfolio = false;
  try {
    const { count: portfolioCount } = await supabase
      .from('doctor_portfolio')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('status', 'published');
    hasPortfolio = (portfolioCount ?? 0) >= 1;
  } catch {
    hasPortfolio = false;
  }

  // 6. Essential tutorials watched
  const { data: essentialTutorials } = await supabase
    .from('tutorials')
    .select('id')
    .eq('is_essential', true)
    .not('published_at', 'is', null)
    .is('archived_at', null)
    .in('audience', ['doctor', 'both']);
  const essentialIds = (essentialTutorials ?? []).map((tutorial) => tutorial.id);

  let essentialWatched = 0;
  if (profile?.id && essentialIds.length > 0) {
    const { count } = await supabase
      .from('tutorial_views')
      .select('id', { count: 'exact', head: true })
      .eq('user_profile_id', profile.id)
      .not('completed_at', 'is', null)
      .in('tutorial_id', essentialIds);
    essentialWatched = count ?? 0;
  }

  // 7. Tempo entre o match e o primeiro contato registrado nos últimos 30 dias.
  const since30dIso = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data: contactedMatches } = await supabase
    .from('matchmaking_matches')
    .select('created_at, contacted_at')
    .eq('doctor_id', doctorId)
    .gte('created_at', since30dIso)
    .not('contacted_at', 'is', null);
  const responseHours = (contactedMatches ?? [])
    .map((match) => {
      const started = new Date(match.created_at).getTime();
      const contacted = new Date(match.contacted_at as string).getTime();
      return Math.max(0, (contacted - started) / 3_600_000);
    })
    .filter(Number.isFinite);
  const avgResponseHours = responseHours.length > 0
    ? responseHours.reduce((sum, hours) => sum + hours, 0) / responseHours.length
    : null;

  // 8. Profile completeness (bio≥100, foto, especialidade, valor>0)
  // Bio/foto vivem em doctor_settings (não em profiles) — UI doctor-facing
  // grava em doctor_settings.bio / doctor_settings.photo_url. Source of truth.
  const { data: dsettings } = await supabase
    .from('doctor_settings')
    .select('bio, photo_url')
    .eq('doctor_id', doctorId)
    .maybeSingle();

  const dsettingsTyped = dsettings as
    | { bio: string | null; photo_url: string | null }
    | null;

  const bioOk = ((dsettingsTyped?.bio?.length) ?? 0) >= 100;
  const photoOk = !!dsettingsTyped?.photo_url;
  const specialtyOk = !!(doctor as { specialty: string | null }).specialty;

  // Preço: vem de doctor_plans (>=1 plano ativo com price_brl_cents > 0)
  let priceOk = false;
  try {
    const { data: activePlans } = await supabase
      .from('doctor_plans')
      .select('price_brl_cents')
      .eq('doctor_id', doctorId)
      .eq('is_active', true)
      .gt('price_brl_cents', 0)
      .limit(1);
    priceOk = (activePlans?.length ?? 0) > 0;
  } catch {
    priceOk = false;
  }

  return {
    has_validated_council: !!(doctor as { crn: string | null }).crn,
    has_cpf: !!profile?.cpf,
    has_published_profile: bioOk && photoOk && specialtyOk && priceOk,
    tutorial_completed_at: profile?.tutorial_completed_at
      ? new Date(profile.tutorial_completed_at)
      : null,
    essential_tutorials_watched: essentialWatched,
    confirmed_appointments: confirmed,
    reviews_count: reviewsCount,
    reviews_avg: reviewsAvg,
    active_slots_count: activeSlotsCount ?? 0,
    has_payout_configured: !!(doctor as { payout_pix_key: string | null })
      .payout_pix_key,
    avg_response_time_hours_30d: avgResponseHours,
    cancellation_rate_90d: cancellation90,
    has_published_portfolio: hasPortfolio,
  };
}
