import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';
import { getActivePerks } from '@/lib/rewards/redeem-effects';

const DAILY_LIMIT = 20;
const HOURLY_LIMIT = 5;
/** Bônus por resgate `apex_credits_50` ativo. */
const REWARD_BONUS_DAILY = 50;

export interface RateLimitResult {
  allowed: boolean;
  reason?: 'daily' | 'hourly';
  resetAt?: string;
  remaining: { daily: number; hourly: number };
}

/**
 * Rate limit pra geração de rascunho de conteúdo via Apex.
 * Conta linhas em apex_audit com tool_name='escrever_rascunho' nas
 * janelas de 1h e 1 dia (calendar day local).
 *
 * Schema real (apex_audit): profile_id (UUID, FK profiles.id), tool_name TEXT,
 * scope TEXT, created_at TIMESTAMPTZ. NÃO há coluna 'action' — o tool_name
 * faz o papel de identificador da operação.
 *
 * 20 drafts/dia + 5 drafts/hora por doctor profile.
 */
export async function checkContentDraftRateLimit(doctorProfileId: string): Promise<RateLimitResult> {
  const admin = createAdminClient();
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 3600_000).toISOString();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

  const [hourlyRes, dailyRes] = await Promise.all([
    admin
      .from('apex_audit')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', doctorProfileId)
      .eq('tool_name', 'escrever_rascunho')
      .gte('created_at', oneHourAgo),
    admin
      .from('apex_audit')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', doctorProfileId)
      .eq('tool_name', 'escrever_rascunho')
      .gte('created_at', startOfDay),
  ]);

  const hourly = hourlyRes.count ?? 0;
  const daily = dailyRes.count ?? 0;

  // Apex Rewards — resgate `apex_credits_50` ativo eleva o cap diário em +50.
  // Resolve doctor_id do profile_id pra checar perks.
  let effectiveDailyLimit = DAILY_LIMIT;
  try {
    const admin = createAdminClient();
    const { data: doc } = await admin
      .from('doctors')
      .select('id')
      .eq('profile_id', doctorProfileId)
      .maybeSingle();
    if (doc?.id) {
      const perks = await getActivePerks(doc.id);
      if (perks.hasApexCreditsBoost) effectiveDailyLimit += REWARD_BONUS_DAILY;
    }
  } catch {
    /* perks check é best-effort — limite default se falhar */
  }

  if (daily >= effectiveDailyLimit) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return {
      allowed: false,
      reason: 'daily',
      resetAt: tomorrow.toISOString(),
      remaining: { daily: 0, hourly: Math.max(0, HOURLY_LIMIT - hourly) },
    };
  }

  if (hourly >= HOURLY_LIMIT) {
    const reset = new Date(now.getTime() + 3600_000);
    return {
      allowed: false,
      reason: 'hourly',
      resetAt: reset.toISOString(),
      remaining: { daily: Math.max(0, DAILY_LIMIT - daily), hourly: 0 },
    };
  }

  return {
    allowed: true,
    remaining: {
      daily: effectiveDailyLimit - daily,
      hourly: HOURLY_LIMIT - hourly,
    },
  };
}
