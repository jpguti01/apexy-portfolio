/**
 * Apex Rewards — E-mail weekly recap.
 *
 * Roda toda segunda-feira de manhã (consolidado dentro de apex-briefing,
 * que já roda 1x por hora). Pra cada doctor enrolled no programa, manda
 * um email com pts ganhos na semana, status, missões, indicações e
 * recompensas alcançáveis.
 *
 * Idempotente: usa tabela `rewards_recap_log` (se existir) ou apenas
 * confia que cron diário com window de 1 segunda/semana é OK.
 */
import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';
import { sendRewardsWeeklyRecap } from '@/lib/email/client';
import { calcLevelFromLifetimePoints, LEVEL_CONFIG, REDEEM_CONFIG, type RedeemReward, type RewardLevel } from './config';

// Import dinâmico pra quebrar ciclo (index → weekly-recap → index).
async function isRewardsEnabled(): Promise<boolean> {
  const mod = await import('./index');
  return mod.isRewardsEnabled();
}

const LEVEL_ORDER: RewardLevel[] = ['bronze', 'prata', 'ouro', 'platina'];

function nextLevelOf(level: RewardLevel): RewardLevel | null {
  const i = LEVEL_ORDER.indexOf(level);
  return i < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[i + 1] : null;
}

/**
 * Envia weekly recap pra todos os doctors enrolled. Cap de envio pra evitar
 * burst (Resend limit). Best-effort — falhas individuais não param o batch.
 *
 * Retorna métricas pra o caller logar.
 */
export async function sendWeeklyRecaps(opts: {
  /** Limite de doctors por execução. Default 100. */
  limit?: number;
  /** Se true, envia mesmo pra quem ganhou 0 pts (re-engagement). Default true. */
  includeZeroEarners?: boolean;
}): Promise<{
  enrolledTotal: number;
  emailsSent: number;
  emailsFailed: number;
  skippedNoEmail: number;
  skippedZero: number;
}> {
  const result = {
    enrolledTotal: 0,
    emailsSent: 0,
    emailsFailed: 0,
    skippedNoEmail: 0,
    skippedZero: 0,
  };

  if (!(await isRewardsEnabled())) return result;

  const admin = createAdminClient();
  const limit = opts.limit ?? 100;
  const includeZeroEarners = opts.includeZeroEarners ?? true;

  // Janela: últimos 7 dias (semana passada — segunda a domingo).
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();

  const { data: enrolled } = await admin
    .from('doctor_rewards')
    .select('doctor_id, total_points, lifetime_points, current_level')
    .order('lifetime_points', { ascending: false })
    .limit(limit);

  if (!enrolled || enrolled.length === 0) return result;
  result.enrolledTotal = enrolled.length;

  for (const row of enrolled) {
    const doctorId = row.doctor_id as string;
    const totalPoints = Number(row.total_points);
    const lifetimePoints = Number(row.lifetime_points);
    const level = (row.current_level as RewardLevel) ?? calcLevelFromLifetimePoints(lifetimePoints);

    // 1. Pontos ganhos na última semana
    const { data: weekEarnings } = await admin
      .from('doctor_rewards_earnings')
      .select('effective_points')
      .eq('doctor_id', doctorId)
      .gte('created_at', weekAgo);

    const pointsThisWeek = (weekEarnings ?? []).reduce(
      (s, e) => s + Number(e.effective_points),
      0,
    );

    if (pointsThisWeek === 0 && !includeZeroEarners) {
      result.skippedZero++;
      continue;
    }

    // 2. Resolver email do doctor (via auth.users → profiles → doctors)
    const { data: doctor } = await admin
      .from('doctors')
      .select('id, profile_id, profiles!inner(name, user_id)')
      .eq('id', doctorId)
      .maybeSingle();

    if (!doctor) {
      result.skippedNoEmail++;
      continue;
    }

    const profile = doctor.profiles as { name?: string; user_id?: string } | null;
    if (!profile?.user_id) {
      result.skippedNoEmail++;
      continue;
    }

    const { data: authUser } = await admin.auth.admin.getUserById(profile.user_id);
    const email = authUser?.user?.email;
    if (!email) {
      result.skippedNoEmail++;
      continue;
    }

    // 3. Missões da semana
    const today = new Date().toISOString().slice(0, 10);
    const { data: missions } = await admin
      .from('doctor_missions')
      .select('status')
      .eq('doctor_id', doctorId)
      .gte('week_start', new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10))
      .lte('week_start', today);

    const missionsTotal = missions?.length ?? 0;
    const missionsCompleted = missions?.filter((m) => m.status === 'completed').length ?? 0;

    // 4. Indicações novas (registered ou converted) na semana
    const { count: newReferrals } = await admin
      .from('doctor_referrals')
      .select('id', { count: 'exact', head: true })
      .eq('referrer_doctor_id', doctorId)
      .in('status', ['registered', 'converted'])
      .gte('created_at', weekAgo);

    // 5. Recompensas alcançáveis (cost ≤ totalPoints, ordenadas por valor crescente)
    const affordableRewards: { label: string; cost: number }[] = [];
    const rewardLabels: Record<RedeemReward, string> = {
      streak_freeze_1d: 'Proteção de streak (anula 1 dia perdido)',
      apex_credits_50: '+50 mensagens Apex Clínico',
      marketplace_boost_7d: 'Boost no marketplace (7 dias)',
      invoice_discount_50: 'R$ 50 desconto na próxima fatura',
      badge_top_nutri: 'Badge Top Nutricionista (permanente)',
      free_month: '1 mês grátis no plano',
      upgrade_master_30d: 'Master por 30 dias (R$ 199 de valor)',
    };

    const sortedRewards = (Object.entries(REDEEM_CONFIG) as [RedeemReward, { costPoints: number }][])
      .sort(([, a], [, b]) => a.costPoints - b.costPoints);

    for (const [reward, cfg] of sortedRewards) {
      if (totalPoints >= cfg.costPoints) {
        affordableRewards.push({ label: rewardLabels[reward], cost: cfg.costPoints });
      }
    }

    // 6. Próximo nível
    const next = nextLevelOf(level);
    const pointsToNext = next ? Math.max(0, LEVEL_CONFIG[next].minPoints - lifetimePoints) : null;

    // 7. Send
    try {
      await sendRewardsWeeklyRecap(email, {
        doctorName: profile.name ?? 'profissional',
        pointsThisWeek,
        totalPoints,
        level,
        pointsToNext,
        nextLevel: next as 'prata' | 'ouro' | 'platina' | null,
        missionsCompleted,
        missionsTotal,
        newReferrals: newReferrals ?? 0,
        affordableRewards,
      });
      result.emailsSent++;
    } catch (err) {
      console.warn('[rewards/weekly-recap] send failed', { doctorId, err });
      result.emailsFailed++;
    }
  }

  return result;
}

/**
 * Detecta se hoje é segunda-feira de manhã em America/Sao_Paulo.
 * Segunda = day 1 (0=Sun, 1=Mon). Janela: 8h-9h local.
 */
export function isWeeklyRecapWindow(now: Date = new Date()): boolean {
  const tz = 'America/Sao_Paulo';
  const local = new Date(now.toLocaleString('en-US', { timeZone: tz }));
  return local.getDay() === 1 && local.getHours() === 8;
}
