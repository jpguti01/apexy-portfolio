/**
 * Apex Rewards — Achievements (Sprint 16).
 *
 * Marcos vitalícios. Diferente de:
 *   - Missões (semanais)
 *   - Níveis (cumulativo de pts)
 *   - Streaks (diário consecutivo)
 *
 * Cada achievement desbloqueia uma única vez. Award via awardPointsSafe
 * com action='achievement_unlocked' + reference_id = achievement_kind.
 */
import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';

export type AchievementKind =
  | 'first_paid'
  | 'consultations_50'
  | 'consultations_500'
  | 'first_5_star'
  | 'five_stars_10'
  | 'referrals_5'
  | 'streak_30'
  | 'platina_reached';

export interface AchievementDef {
  kind: AchievementKind;
  title: string;
  description: string;
  /** Pontos bônus ao desbloquear. */
  rewardPoints: number;
  /** Cor RGB pra display. */
  rgb: string;
  /** Categoria pra agrupamento UI. */
  category: 'consultations' | 'reviews' | 'referrals' | 'engagement' | 'milestone';
  /** Hint mostrado quando bloqueado. */
  hint: string;
}

export const ACHIEVEMENT_DEFS: Record<AchievementKind, AchievementDef> = {
  first_paid: {
    kind: 'first_paid',
    title: 'Primeira consulta',
    description: 'Atendeu sua primeira consulta paga via Apex',
    rewardPoints: 100,
    rgb: '212 245 106',
    category: 'consultations',
    hint: 'Atenda 1 consulta paga',
  },
  consultations_50: {
    kind: 'consultations_50',
    title: 'Meio centenário',
    description: '50 consultas pagas atendidas via Apex',
    rewardPoints: 500,
    rgb: '212 245 106',
    category: 'consultations',
    hint: 'Atenda 50 consultas pagas',
  },
  consultations_500: {
    kind: 'consultations_500',
    title: 'Pilar Apex',
    description: '500 consultas atendidas — você é fundamental',
    rewardPoints: 5000,
    rgb: '168 85 247',
    category: 'consultations',
    hint: 'Atenda 500 consultas pagas',
  },
  first_5_star: {
    kind: 'first_5_star',
    title: 'Primeiro 5 estrelas',
    description: 'Recebeu sua primeira avaliação 5★',
    rewardPoints: 150,
    rgb: '234 179 8',
    category: 'reviews',
    hint: 'Receba 1 avaliação 5★',
  },
  five_stars_10: {
    kind: 'five_stars_10',
    title: 'Excelência consistente',
    description: '10 avaliações 5★ recebidas',
    rewardPoints: 1000,
    rgb: '234 179 8',
    category: 'reviews',
    hint: 'Receba 10 avaliações 5★',
  },
  referrals_5: {
    kind: 'referrals_5',
    title: 'Embaixador Apex',
    description: '5 indicações convertidas em assinantes pagantes',
    rewardPoints: 2000,
    rgb: '212 175 95',
    category: 'referrals',
    hint: 'Tenha 5 indicações pagantes',
  },
  streak_30: {
    kind: 'streak_30',
    title: 'Disciplina de 30 dias',
    description: 'Login 30 dias consecutivos',
    rewardPoints: 1000,
    rgb: '239 68 68',
    category: 'engagement',
    hint: 'Login 30 dias seguidos',
  },
  platina_reached: {
    kind: 'platina_reached',
    title: 'Nível Platina',
    description: 'Acumulou 20.000 lifetime points — power user',
    rewardPoints: 5000,
    rgb: '212 245 106',
    category: 'milestone',
    hint: 'Acumule 20.000 lifetime pts',
  },
};

/**
 * Verifica e desbloqueia achievements pendentes pro doctor.
 * Chamado dentro de processPassiveRewards.
 *
 * Idempotência: row em doctor_achievements tem UNIQUE(doctor_id, kind),
 * então re-execução é no-op pra achievements já desbloqueados.
 */
export async function processAchievements(doctorId: string): Promise<{
  unlocked: AchievementKind[];
}> {
  const admin = createAdminClient();

  // Quais o doctor já tem
  const { data: existing } = await admin
    .from('doctor_achievements')
    .select('achievement_kind')
    .eq('doctor_id', doctorId);
  const owned = new Set((existing ?? []).map((e) => e.achievement_kind as AchievementKind));

  const unlocked: AchievementKind[] = [];

  // Métricas pré-computadas — 1 query batch
  const [paidConsultsRes, fiveStarsRes, referralsRes, rewardsRes] = await Promise.all([
    admin
      .from('doctor_rewards_earnings')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('action', 'consultation_paid'),
    admin
      .from('doctor_rewards_earnings')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('action', 'review_5_star'),
    admin
      .from('doctor_referrals')
      .select('id', { count: 'exact', head: true })
      .eq('referrer_doctor_id', doctorId)
      .eq('status', 'converted'),
    admin
      .from('doctor_rewards')
      .select('current_level, longest_streak_days, lifetime_points')
      .eq('doctor_id', doctorId)
      .maybeSingle(),
  ]);

  const paidCount = paidConsultsRes.count ?? 0;
  const fiveCount = fiveStarsRes.count ?? 0;
  const refCount = referralsRes.count ?? 0;
  const longestStreak = rewardsRes.data?.longest_streak_days ?? 0;
  const level = rewardsRes.data?.current_level ?? 'bronze';

  // Avalia cada achievement
  const candidates: { kind: AchievementKind; reached: boolean }[] = [
    { kind: 'first_paid', reached: paidCount >= 1 },
    { kind: 'consultations_50', reached: paidCount >= 50 },
    { kind: 'consultations_500', reached: paidCount >= 500 },
    { kind: 'first_5_star', reached: fiveCount >= 1 },
    { kind: 'five_stars_10', reached: fiveCount >= 10 },
    { kind: 'referrals_5', reached: refCount >= 5 },
    { kind: 'streak_30', reached: longestStreak >= 30 },
    { kind: 'platina_reached', reached: level === 'platina' },
  ];

  for (const { kind, reached } of candidates) {
    if (!reached || owned.has(kind)) continue;

    const def = ACHIEVEMENT_DEFS[kind];

    // Insert achievement (UNIQUE constraint protege duplicatas em race)
    const { error } = await admin
      .from('doctor_achievements')
      .insert({
        doctor_id: doctorId,
        achievement_kind: kind,
        reward_points: def.rewardPoints,
      });

    if (error) {
      // Se for duplicate (race), apenas pula
      if (!error.message?.includes('duplicate')) {
        console.warn('[achievements/insert]', error);
      }
      continue;
    }

    // Award pts via awardPointsSafe — import dinâmico pra evitar ciclo
    const { awardPointsSafe } = await import('./index');
    await awardPointsSafe({
      doctorId,
      action: 'achievement_unlocked',
      basePointsOverride: def.rewardPoints,
      referenceId: kind,
      metadata: { achievement_kind: kind, title: def.title },
    });

    unlocked.push(kind);
  }

  return { unlocked };
}

/**
 * Lista achievements do doctor pra UI.
 */
export interface AchievementRow {
  kind: AchievementKind;
  title: string;
  description: string;
  hint: string;
  rgb: string;
  category: AchievementDef['category'];
  rewardPoints: number;
  unlocked: boolean;
  unlockedAt: string | null;
  /** Progresso atual (0-target). Mostra "23/50" pros locked. */
  progressCurrent: number;
  progressTarget: number;
}

const ACHIEVEMENT_TARGETS: Record<AchievementKind, number> = {
  first_paid: 1,
  consultations_50: 50,
  consultations_500: 500,
  first_5_star: 1,
  five_stars_10: 10,
  referrals_5: 5,
  streak_30: 30,
  platina_reached: 20000, // lifetime_points threshold
};

/**
 * Achievements públicos pro perfil marketplace — apenas categoria 'consultations'
 * e 'milestone' que são prova social legítima pro paciente. Categorias
 * 'reviews', 'referrals' e 'engagement' ficam privadas (privacy-friendly).
 *
 * Limita a 3 achievements pra não poluir o perfil.
 */
export async function getPublicAchievements(doctorId: string): Promise<{
  kind: AchievementKind;
  title: string;
  rgb: string;
}[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('doctor_achievements')
    .select('achievement_kind, unlocked_at')
    .eq('doctor_id', doctorId)
    .order('unlocked_at', { ascending: false });

  const PUBLIC_CATEGORIES: AchievementDef['category'][] = ['consultations', 'milestone'];

  const visible = (data ?? [])
    .map((row) => ACHIEVEMENT_DEFS[row.achievement_kind as AchievementKind])
    .filter((def) => def && PUBLIC_CATEGORIES.includes(def.category))
    // ordena por reward_points desc — exibe os de maior peso primeiro
    .sort((a, b) => b.rewardPoints - a.rewardPoints)
    .slice(0, 3);

  return visible.map((def) => ({
    kind: def.kind,
    title: def.title,
    rgb: def.rgb,
  }));
}

export async function getDoctorAchievements(doctorId: string): Promise<AchievementRow[]> {
  const admin = createAdminClient();

  // Owned + métricas em paralelo pra computar progress
  const [ownedRes, paidRes, fiveRes, refRes, rewardsRes] = await Promise.all([
    admin
      .from('doctor_achievements')
      .select('achievement_kind, unlocked_at')
      .eq('doctor_id', doctorId),
    admin
      .from('doctor_rewards_earnings')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('action', 'consultation_paid'),
    admin
      .from('doctor_rewards_earnings')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('action', 'review_5_star'),
    admin
      .from('doctor_referrals')
      .select('id', { count: 'exact', head: true })
      .eq('referrer_doctor_id', doctorId)
      .eq('status', 'converted'),
    admin
      .from('doctor_rewards')
      .select('longest_streak_days, lifetime_points')
      .eq('doctor_id', doctorId)
      .maybeSingle(),
  ]);

  const ownedMap = new Map(
    (ownedRes.data ?? []).map((o) => [o.achievement_kind as AchievementKind, o.unlocked_at as string])
  );

  const paidCount = paidRes.count ?? 0;
  const fiveCount = fiveRes.count ?? 0;
  const refCount = refRes.count ?? 0;
  const longestStreak = rewardsRes.data?.longest_streak_days ?? 0;
  const lifetimePts = rewardsRes.data?.lifetime_points ?? 0;

  const progressByKind: Record<AchievementKind, number> = {
    first_paid: paidCount,
    consultations_50: paidCount,
    consultations_500: paidCount,
    first_5_star: fiveCount,
    five_stars_10: fiveCount,
    referrals_5: refCount,
    streak_30: longestStreak,
    platina_reached: lifetimePts,
  };

  return (Object.values(ACHIEVEMENT_DEFS) as AchievementDef[]).map((def) => ({
    kind: def.kind,
    title: def.title,
    description: def.description,
    hint: def.hint,
    rgb: def.rgb,
    category: def.category,
    rewardPoints: def.rewardPoints,
    unlocked: ownedMap.has(def.kind),
    unlockedAt: ownedMap.get(def.kind) ?? null,
    progressCurrent: progressByKind[def.kind],
    progressTarget: ACHIEVEMENT_TARGETS[def.kind],
  }));
}
