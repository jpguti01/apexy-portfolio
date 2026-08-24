/**
 * Apex Rewards — Missões semanais (Sprint 7).
 *
 * Cada doctor recebe 3 missões aleatórias por semana (segunda a domingo).
 * Progresso recalculado lazy quando doctor abre saldo (via processPassiveRewards).
 * Ao completar, awardPoints é chamado com a ação `admin_grant` (categoria neutra).
 */
import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';
// Imports dinâmicos pra quebrar ciclo: index.ts importa este módulo (await import)
// e este precisa de awardPointsSafe/isRewardsEnabled — circular se estático.
async function awardPointsSafe(input: Parameters<typeof import('./index').awardPointsSafe>[0]) {
  const mod = await import('./index');
  return mod.awardPointsSafe(input);
}
async function isRewardsEnabled(): Promise<boolean> {
  const mod = await import('./index');
  return mod.isRewardsEnabled();
}

export type MissionKind =
  | 'consultations_3'
  | 'consultations_5'
  | 'consultations_10'
  | 'review_5_star'
  | 'review_5_star_x2'
  | 'content_publish'
  | 'referral_registered'
  | 'marketplace_lead';

export interface MissionTemplate {
  kind: MissionKind;
  label: string;
  description: string;
  target: number;
  rewardPoints: number;
  /** Pesos pra weighted random — missões mais raras pesam menos. */
  weight: number;
}

export const MISSION_TEMPLATES: MissionTemplate[] = [
  {
    kind: 'consultations_3',
    label: 'Atenda 3 consultas pagas',
    description: 'Confirme 3 consultas via Apex esta semana.',
    target: 3,
    rewardPoints: 100,
    weight: 30,
  },
  {
    kind: 'consultations_5',
    label: 'Atenda 5 consultas pagas',
    description: 'Confirme 5 consultas via Apex esta semana.',
    target: 5,
    rewardPoints: 200,
    weight: 25,
  },
  {
    kind: 'consultations_10',
    label: 'Atenda 10 consultas pagas',
    description: 'Confirme 10 consultas via Apex esta semana.',
    target: 10,
    rewardPoints: 500,
    weight: 10,
  },
  {
    kind: 'review_5_star',
    label: 'Receba 1 avaliação 5★',
    description: 'Conquiste pelo menos 1 avaliação 5 estrelas esta semana.',
    target: 1,
    rewardPoints: 150,
    weight: 25,
  },
  {
    kind: 'review_5_star_x2',
    label: 'Receba 2 avaliações 5★',
    description: 'Conquiste 2 avaliações 5 estrelas esta semana.',
    target: 2,
    rewardPoints: 350,
    weight: 12,
  },
  {
    kind: 'content_publish',
    label: 'Publique 1 conteúdo no catálogo',
    description: 'Publique uma receita ou treino expert no catálogo.',
    target: 1,
    rewardPoints: 250,
    weight: 18,
  },
  {
    kind: 'referral_registered',
    label: 'Indique 1 colega',
    description: 'Tenha pelo menos 1 indicação se cadastrar pela sua URL.',
    target: 1,
    rewardPoints: 200,
    weight: 18,
  },
  {
    kind: 'marketplace_lead',
    label: 'Receba 1 paciente do marketplace',
    description: 'Conquiste 1 paciente novo via atribuição de marketplace.',
    target: 1,
    rewardPoints: 250,
    weight: 15,
  },
];

const TEMPLATE_BY_KIND: Record<MissionKind, MissionTemplate> = Object.fromEntries(
  MISSION_TEMPLATES.map((t) => [t.kind, t])
) as Record<MissionKind, MissionTemplate>;

/**
 * Início da semana (segunda 00h em America/Sao_Paulo) em formato YYYY-MM-DD.
 */
export function currentWeekStart(date: Date = new Date()): string {
  const tz = 'America/Sao_Paulo';
  const localStr = date.toLocaleString('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const local = new Date(localStr + 'T12:00:00');
  const dow = (local.getDay() + 6) % 7; // 0 = segunda
  local.setDate(local.getDate() - dow);
  return local.toISOString().slice(0, 10);
}

/**
 * Weighted random — escolhe N missões distintas, ponderado pelos weights.
 */
function pickWeightedMissions(n: number): MissionTemplate[] {
  const pool = [...MISSION_TEMPLATES];
  const picked: MissionTemplate[] = [];
  for (let i = 0; i < n && pool.length > 0; i++) {
    const totalWeight = pool.reduce((s, t) => s + t.weight, 0);
    let r = Math.random() * totalWeight;
    let idx = 0;
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].weight;
      if (r <= 0) {
        idx = j;
        break;
      }
    }
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return picked;
}

function isIgnorableMissionInsertError(error: { code?: string; message?: string }) {
  const message = error.message?.toLowerCase() ?? '';
  return (
    error.code === '23503' ||
    error.code === '23505' ||
    message.includes('duplicate') ||
    message.includes('foreign key')
  );
}

/**
 * Garante que doctor tem 3 missões pra semana atual. Cria se faltarem.
 * Idempotente — chamado em todo balance check.
 */
export async function ensureWeeklyMissions(doctorId: string): Promise<void> {
  const admin = createAdminClient();
  const weekStart = currentWeekStart();

  const { data: doctor } = await admin
    .from('doctors')
    .select('id')
    .eq('id', doctorId)
    .maybeSingle();

  if (!doctor) return;

  // Conta quantas missões já existem nessa semana pra esse doctor
  const { count } = await admin
    .from('doctor_missions')
    .select('id', { count: 'exact', head: true })
    .eq('doctor_id', doctorId)
    .eq('week_start', weekStart);

  if ((count ?? 0) >= 3) return;

  // Marca semanas anteriores como expired (best-effort housekeeping)
  await admin
    .from('doctor_missions')
    .update({ status: 'expired' })
    .eq('doctor_id', doctorId)
    .eq('status', 'active')
    .lt('week_start', weekStart);

  // Cria 3 - quantas já existem
  const needed = 3 - (count ?? 0);
  const picks = pickWeightedMissions(needed);

  for (const tpl of picks) {
    await admin
      .from('doctor_missions')
      .insert({
        doctor_id: doctorId,
        mission_kind: tpl.kind,
        target_count: tpl.target,
        current_count: 0,
        reward_points: tpl.rewardPoints,
        week_start: weekStart,
        status: 'active',
      })
      .then(({ error }) => {
        // Tem unique constraint (doctor, week_start, kind) — colisão é ok, ignora.
        if (error && !isIgnorableMissionInsertError(error)) {
          console.warn('[missions/insert]', error.message);
        }
      });
  }
}

/**
 * Para cada missão active (weekly da semana corrente OU custom dentro da janela),
 * recalcula current_count. Se atingir target, marca como completed e pontua.
 *
 * Custom missions usam `created_at` da própria mission row como início do
 * período de contagem (ou `expires_at - 7d` como fallback) — consistente com
 * a janela definida pelo admin.
 */
export async function progressWeeklyMissions(doctorId: string): Promise<{
  completed: MissionKind[];
}> {
  const admin = createAdminClient();
  const weekStart = currentWeekStart();
  const weekStartIso = new Date(weekStart + 'T00:00:00-03:00').toISOString();
  const nowIso = new Date().toISOString();

  // Weekly missions (semana corrente, não-custom) + custom missions (active + within window)
  const { data: weekly } = await admin
    .from('doctor_missions')
    .select('id, mission_kind, target_count, current_count, reward_points, is_custom, created_at, expires_at')
    .eq('doctor_id', doctorId)
    .eq('week_start', weekStart)
    .eq('is_custom', false)
    .eq('status', 'active');

  const { data: customs } = await admin
    .from('doctor_missions')
    .select('id, mission_kind, target_count, current_count, reward_points, is_custom, created_at, expires_at')
    .eq('doctor_id', doctorId)
    .eq('is_custom', true)
    .eq('status', 'active')
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`);

  const missions = [...(weekly ?? []), ...(customs ?? [])];

  if (missions.length === 0) return { completed: [] };

  // Resolve profile_id pra calcular content_publish
  const { data: doctor } = await admin
    .from('doctors')
    .select('profile_id')
    .eq('id', doctorId)
    .maybeSingle();
  const profileId = doctor?.profile_id ?? null;

  const completed: MissionKind[] = [];

  for (const m of missions) {
    const kind = m.mission_kind as MissionKind;
    // Pra missão custom, conta a partir de created_at; weekly usa weekStartIso
    const periodStart = m.is_custom
      ? (m.created_at as string) ?? weekStartIso
      : weekStartIso;
    const newCount = await calculateMissionProgress(doctorId, profileId, kind, periodStart);

    if (newCount === m.current_count) continue;

    const reachedTarget = newCount >= m.target_count;

    if (reachedTarget) {
      await admin
        .from('doctor_missions')
        .update({
          current_count: newCount,
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', m.id);

      // Pontua via awardPointsSafe (admin_grant categoria + override base points)
      await awardPointsSafe({
        doctorId,
        action: 'admin_grant',
        basePointsOverride: m.reward_points,
        referenceId: m.id,
        metadata: { mission_kind: kind, kind_label: TEMPLATE_BY_KIND[kind].label },
      });

      completed.push(kind);
    } else {
      await admin.from('doctor_missions').update({ current_count: newCount }).eq('id', m.id);
    }
  }

  return { completed };
}

async function calculateMissionProgress(
  doctorId: string,
  profileId: string | null,
  kind: MissionKind,
  weekStartIso: string,
): Promise<number> {
  const admin = createAdminClient();

  switch (kind) {
    case 'consultations_3':
    case 'consultations_5':
    case 'consultations_10': {
      const { count } = await admin
        .from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('doctor_id', doctorId)
        .eq('status', 'confirmed')
        .gte('created_at', weekStartIso);
      return count ?? 0;
    }
    case 'review_5_star':
    case 'review_5_star_x2': {
      const { count } = await admin
        .from('doctor_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('doctor_id', doctorId)
        .eq('stars', 5)
        .gte('created_at', weekStartIso);
      return count ?? 0;
    }
    case 'content_publish': {
      if (!profileId) return 0;
      const { count } = await admin
        .from('content_items')
        .select('id', { count: 'exact', head: true })
        .eq('creator_id', profileId)
        .eq('faixa', 'expert')
        .eq('status', 'published')
        .gte('published_at', weekStartIso);
      return count ?? 0;
    }
    case 'referral_registered': {
      const { count } = await admin
        .from('doctor_referrals')
        .select('id', { count: 'exact', head: true })
        .eq('referrer_doctor_id', doctorId)
        .in('status', ['registered', 'converted'])
        .gte('created_at', weekStartIso);
      return count ?? 0;
    }
    case 'marketplace_lead': {
      const { count } = await admin
        .from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('doctor_id', doctorId)
        .not('attributed_content_id', 'is', null)
        .gte('created_at', weekStartIso);
      return count ?? 0;
    }
    default:
      return 0;
  }
}

/**
 * Lista missões da semana atual pra UI.
 */
export interface MissionRow {
  id: string;
  kind: MissionKind;
  label: string;
  description: string;
  target: number;
  current: number;
  rewardPoints: number;
  status: 'active' | 'completed' | 'expired';
  completedAt: string | null;
  progressPct: number;
  isCustom: boolean;
  expiresAt: string | null;
  campaignId: string | null;
}

export async function getWeeklyMissions(doctorId: string): Promise<MissionRow[]> {
  if (!(await isRewardsEnabled())) return [];

  const admin = createAdminClient();
  const weekStart = currentWeekStart();
  const nowIso = new Date().toISOString();

  // Weekly da semana corrente + customs ativas (within window)
  const [weekly, customs] = await Promise.all([
    admin
      .from('doctor_missions')
      .select('id, mission_kind, target_count, current_count, reward_points, status, completed_at, is_custom, custom_title, custom_description, expires_at, campaign_id')
      .eq('doctor_id', doctorId)
      .eq('week_start', weekStart)
      .eq('is_custom', false)
      .order('created_at', { ascending: true }),
    admin
      .from('doctor_missions')
      .select('id, mission_kind, target_count, current_count, reward_points, status, completed_at, is_custom, custom_title, custom_description, expires_at, campaign_id')
      .eq('doctor_id', doctorId)
      .eq('is_custom', true)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order('created_at', { ascending: false }),
  ]);

  const data = [...(customs.data ?? []), ...(weekly.data ?? [])]; // customs primeiro (destaque)

  return data.map((m) => {
    const kind = m.mission_kind as MissionKind;
    const tpl = TEMPLATE_BY_KIND[kind];
    const isCustom = (m.is_custom as boolean) ?? false;
    return {
      id: m.id,
      kind,
      label: isCustom ? ((m.custom_title as string | null) ?? tpl?.label ?? kind) : (tpl?.label ?? kind),
      description: isCustom ? ((m.custom_description as string | null) ?? tpl?.description ?? '') : (tpl?.description ?? ''),
      target: m.target_count,
      current: m.current_count,
      rewardPoints: m.reward_points,
      status: m.status as 'active' | 'completed' | 'expired',
      completedAt: m.completed_at,
      progressPct: m.target_count > 0 ? Math.min(100, (m.current_count / m.target_count) * 100) : 0,
      isCustom,
      expiresAt: m.expires_at as string | null,
      campaignId: m.campaign_id as string | null,
    };
  });
}
