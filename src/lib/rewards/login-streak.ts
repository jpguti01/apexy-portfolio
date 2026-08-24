/**
 * Apex Rewards — Login streaks (Sprint 10).
 *
 * Tracks dias consecutivos de uso. Cada visita ao /api/rewards/balance
 * conta como "login do dia". Award bonus em thresholds (3/7/14/30 dias)
 * via action 'login_streak_bonus' (idempotência via reference_id que é o
 * próprio threshold + ano-semana, garantindo 1 award por threshold).
 */
import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';
// Import dinâmico pra quebrar ciclo (index → login-streak → index).
async function awardPointsSafe(input: Parameters<typeof import('./index').awardPointsSafe>[0]) {
  const mod = await import('./index');
  return mod.awardPointsSafe(input);
}

interface StreakThreshold {
  days: number;
  bonusPoints: number;
}

export const STREAK_THRESHOLDS: StreakThreshold[] = [
  { days: 3, bonusPoints: 50 },
  { days: 7, bonusPoints: 200 },
  { days: 14, bonusPoints: 500 },
  { days: 30, bonusPoints: 1500 },
];

function todayLocal(): string {
  const tz = 'America/Sao_Paulo';
  const local = new Date().toLocaleString('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return local;
}

function yesterdayLocal(): string {
  const tz = 'America/Sao_Paulo';
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toLocaleString('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
}

export interface LoginStreakResult {
  currentStreak: number;
  longestStreak: number;
  bonusAwarded: { days: number; points: number } | null;
  isNewLogin: boolean;
  /** True se um streak_freeze_1d ativo foi consumido pra preservar o streak. */
  freezeConsumed: boolean;
}

/**
 * Atualiza o streak de login do doctor + awarda bônus se atingiu threshold.
 * Chamado em todo /api/rewards/balance (lazy, sem cron).
 */
export async function processLoginStreak(doctorId: string): Promise<LoginStreakResult> {
  const admin = createAdminClient();
  const today = todayLocal();
  const yesterday = yesterdayLocal();

  const { data: row } = await admin
    .from('doctor_rewards')
    .select('last_login_date, login_streak_days, longest_streak_days, total_points, auto_freeze_enabled')
    .eq('doctor_id', doctorId)
    .maybeSingle();

  if (!row) {
    return { currentStreak: 0, longestStreak: 0, bonusAwarded: null, isNewLogin: false, freezeConsumed: false };
  }

  const lastLogin = row.last_login_date;
  const currentStreak = row.login_streak_days ?? 0;
  const longestStreak = row.longest_streak_days ?? 0;
  const totalPoints = row.total_points ?? 0;
  const autoFreezeEnabled = row.auto_freeze_enabled ?? false;

  // Mesmo dia: no-op
  if (lastLogin === today) {
    return { currentStreak, longestStreak, bonusAwarded: null, isNewLogin: false, freezeConsumed: false };
  }

  // Calcula novo streak
  let newStreak: number;
  let freezeConsumed = false;

  if (!lastLogin) {
    newStreak = 1;
  } else if (lastLogin === yesterday) {
    newStreak = currentStreak + 1;
  } else {
    // Pulou pelo menos 1 dia — checa se há streak_freeze ativo pra consumir
    const dayBeforeYesterday = new Date();
    dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2);
    const dayBeforeYesterdayLocal = dayBeforeYesterday
      .toLocaleString('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });

    if (lastLogin === dayBeforeYesterdayLocal) {
      // Pulou exatamente 1 dia — pode ser salvo por freeze
      const { data: freezes } = await admin
        .from('doctor_rewards_redemptions')
        .select('id, expires_at')
        .eq('doctor_id', doctorId)
        .eq('reward', 'streak_freeze_1d')
        .eq('status', 'active')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: true })
        .limit(1);

      if (freezes && freezes.length > 0) {
        // Consome freeze pré-comprado + mantém streak
        await admin
          .from('doctor_rewards_redemptions')
          .update({ status: 'consumed' })
          .eq('id', freezes[0].id);
        newStreak = currentStreak + 1;
        freezeConsumed = true;
      } else if (autoFreezeEnabled && currentStreak >= 7 && totalPoints >= 300) {
        // Auto-buy freeze: doctor opt-in e tem pts suficientes pra autoresgatar
        const expiresAt = new Date(Date.now() + 30 * 86400_000).toISOString();
        await admin.from('doctor_rewards_redemptions').insert({
          doctor_id: doctorId,
          reward: 'streak_freeze_1d',
          cost_points: 300,
          status: 'consumed', // já consome no mesmo ato
          expires_at: expiresAt,
          metadata: { auto_purchased: true } as never,
        });
        // Decrementa pontos
        await admin
          .from('doctor_rewards')
          .update({ total_points: totalPoints - 300 })
          .eq('doctor_id', doctorId);
        newStreak = currentStreak + 1;
        freezeConsumed = true;
      } else {
        newStreak = 1;
      }
    } else {
      // Pulou 2+ dias — sem freeze salva
      newStreak = 1;
    }
  }

  const newLongest = Math.max(longestStreak, newStreak);

  await admin
    .from('doctor_rewards')
    .update({
      last_login_date: today,
      login_streak_days: newStreak,
      longest_streak_days: newLongest,
    })
    .eq('doctor_id', doctorId);

  // Awarda bônus se hit exato em threshold (3, 7, 14, 30)
  const threshold = STREAK_THRESHOLDS.find((t) => t.days === newStreak);
  let bonusAwarded: { days: number; points: number } | null = null;

  if (threshold) {
    // ReferenceId = doctorId + threshold + week — garante idempotência mesmo
    // se doctor refizer o streak (não deveria, mas anti-double-award)
    const yearWeek = `${today.slice(0, 4)}-w${getWeekNumber(today)}`;
    const refId = `${threshold.days}-${yearWeek}`;
    const result = await awardPointsSafe({
      doctorId,
      action: 'login_streak_bonus',
      basePointsOverride: threshold.bonusPoints,
      referenceId: refId,
      metadata: { streak_days: threshold.days },
    });
    void result;
    bonusAwarded = { days: threshold.days, points: threshold.bonusPoints };
  }

  return { currentStreak: newStreak, longestStreak: newLongest, bonusAwarded, isNewLogin: true, freezeConsumed };
}

function getWeekNumber(dateStr: string): number {
  const d = new Date(dateStr + 'T12:00:00');
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400_000 + 1) / 7);
}

/**
 * Retorna info do streak pra UI mostrar saldo.
 */
export interface StreakInfo {
  current: number;
  longest: number;
  nextThreshold: { days: number; bonusPoints: number } | null;
  daysToNextThreshold: number;
  autoFreezeEnabled: boolean;
}

export async function getStreakInfo(doctorId: string): Promise<StreakInfo> {
  const admin = createAdminClient();
  const { data: row } = await admin
    .from('doctor_rewards')
    .select('login_streak_days, longest_streak_days, auto_freeze_enabled')
    .eq('doctor_id', doctorId)
    .maybeSingle();

  const current = row?.login_streak_days ?? 0;
  const longest = row?.longest_streak_days ?? 0;
  const autoFreezeEnabled = row?.auto_freeze_enabled ?? false;

  const next = STREAK_THRESHOLDS.find((t) => t.days > current) ?? null;

  return {
    current,
    longest,
    nextThreshold: next ? { days: next.days, bonusPoints: next.bonusPoints } : null,
    daysToNextThreshold: next ? next.days - current : 0,
    autoFreezeEnabled,
  };
}
