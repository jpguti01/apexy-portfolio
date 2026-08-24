// src/lib/tokens/earn.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/types/database';
import { TOKEN_ACTIONS, MONTHLY_EARN_CAP } from './catalog';
import type { TokenActionKey, EarnResult } from './types';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { trackEvent } from '@/lib/analytics';

export interface EarnOpts {
  sourceKind?: string;
  sourceId?: string;
  meta?: Record<string, unknown>;
}

export async function earnTokensWithClient(
  sb: SupabaseClient<Database>,
  patientId: string,
  action: TokenActionKey,
  opts: EarnOpts = {}
): Promise<EarnResult> {
  // 1. Patient lookup (precisa de profile_id pra rollout do feature flag)
  const { data: patient } = await sb
    .from('patients')
    .select('profile_id, tokens_balance, tokens_earned_30d')
    .eq('id', patientId)
    .maybeSingle();
  if (!patient) return { ok: false, delta: 0, reason: 'unknown_action' };

  // 2. Feature flag — desligado bloqueia tudo
  const enabled = await isFeatureEnabled(sb, 'tokens_engagement_enabled', patient.profile_id);
  if (!enabled) return { ok: false, delta: 0, reason: 'feature_disabled' };

  // 3. Config da action
  const config = TOKEN_ACTIONS[action];
  if (!config) return { ok: false, delta: 0, reason: 'unknown_action' };

  // 4. Caps específicos (daily / weekly / per_entity / weekly_cap_per_entity / lifetime)
  const capCheck = await evaluateActionCaps(sb, patientId, action, opts.sourceId);
  if (!capCheck.ok) return { ok: false, delta: 0, reason: 'cap_exceeded' };

  // 5. Cap mensal global (200 tokens / 30d rolling)
  const earned30d = patient.tokens_earned_30d ?? 0;
  if (earned30d + config.delta > MONTHLY_EARN_CAP) {
    await sb.from('token_transactions').insert({
      patient_id: patientId,
      delta: 0,
      reason: 'monthly_cap_blocked',
      source_kind: opts.sourceKind ?? null,
      source_id: opts.sourceId ?? null,
      meta_json: {
        intended_action: action,
        intended_delta: config.delta,
        ...(opts.meta ?? {}),
      } as Json,
    });
    // Telemetria: cap mensal bloqueou earn — best-effort.
    // `cap_remaining_days` é uma estimativa simples: 30 - (dias desde mais
    // antiga transaction nos últimos 30d). Aproximamos com 30 quando a
    // janela está cheia (já estava saturada antes deste earn).
    await trackEventSafely(sb, patientId, {
      name: 'tokens_cap_blocked',
      props: {
        delta_lost: config.delta,
        cap_remaining_days: 30,
      },
    });
    return { ok: false, delta: 0, reason: 'monthly_cap' };
  }

  // 6. Insere transação + atualiza saldo
  // (idealmente via RPC atômica em produção; aqui dois statements consecutivos)
  const { error: txErr } = await sb.from('token_transactions').insert({
    patient_id: patientId,
    delta: config.delta,
    reason: action,
    source_kind: opts.sourceKind ?? null,
    source_id: opts.sourceId ?? null,
    meta_json: (opts.meta ?? {}) as Json,
  });
  if (txErr) return { ok: false, delta: 0, reason: 'unknown_action' };

  const newBalance = (patient.tokens_balance ?? 0) + config.delta;
  await sb
    .from('patients')
    .update({
      tokens_balance: newBalance,
      tokens_earned_30d: earned30d + config.delta,
    })
    .eq('id', patientId);

  // Telemetria: earn-success — best-effort, nunca interrompe o earn.
  await trackEventSafely(sb, patientId, {
    name: 'tokens_earned',
    props: {
      reason: action,
      delta: config.delta,
      balance_after: newBalance,
      source_kind: opts.sourceKind ?? null,
      source_id: opts.sourceId ?? null,
    },
  });

  return { ok: true, delta: config.delta, balance_after: newBalance };
}

// Wrapper paranoico — `trackEvent` já engole erros internamente, mas aqui
// envolvemos com try/catch adicional pra blindar contra qualquer falha de
// import/módulo. Telemetria nunca pode interromper o caminho do earn.
async function trackEventSafely(
  sb: SupabaseClient<Database>,
  patientId: string,
  event: Parameters<typeof trackEvent>[1]
): Promise<void> {
  try {
    await trackEvent(sb, event, { patient_id: patientId });
  } catch (err) {
    console.warn('[tokens/earn] telemetry failed', err);
  }
}

async function evaluateActionCaps(
  sb: SupabaseClient<Database>,
  patientId: string,
  action: TokenActionKey,
  sourceId?: string
): Promise<{ ok: boolean; reason?: string }> {
  const config = TOKEN_ACTIONS[action];

  // lifetime cap (welcome_bonus)
  if (config.lifetime_cap) {
    const { count } = await sb
      .from('token_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patientId)
      .eq('reason', action);
    if ((count ?? 0) >= config.lifetime_cap) return { ok: false, reason: 'lifetime_cap' };
  }

  // daily cap
  if (config.daily_cap) {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const { count } = await sb
      .from('token_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patientId)
      .eq('reason', action)
      .gt('delta', 0)
      .gte('created_at', startOfDay.toISOString());
    if ((count ?? 0) >= config.daily_cap) return { ok: false, reason: 'daily_cap' };
  }

  // weekly cap (rolling 7 dias)
  if (config.weekly_cap) {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { count } = await sb
      .from('token_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patientId)
      .eq('reason', action)
      .gt('delta', 0)
      .gte('created_at', cutoff);
    if ((count ?? 0) >= config.weekly_cap) return { ok: false, reason: 'weekly_cap' };
  }

  // per_entity_cap (1× por share_link / conquista)
  if (config.per_entity_cap && sourceId) {
    const { count } = await sb
      .from('token_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patientId)
      .eq('reason', action)
      .eq('source_id', sourceId);
    if ((count ?? 0) >= config.per_entity_cap) return { ok: false, reason: 'per_entity_cap' };
  }

  // weekly_cap_per_entity (2× por publicação por semana)
  if (config.weekly_cap_per_entity && sourceId) {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { count } = await sb
      .from('token_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', patientId)
      .eq('reason', action)
      .eq('source_id', sourceId)
      .gte('created_at', cutoff);
    if ((count ?? 0) >= config.weekly_cap_per_entity) {
      return { ok: false, reason: 'weekly_cap_per_entity' };
    }
  }

  return { ok: true };
}

// Wrapper que cria o cliente — usado por server actions.
export async function earnTokens(
  patientId: string,
  action: TokenActionKey,
  opts: EarnOpts = {}
): Promise<EarnResult> {
  const { createClient } = await import('@/lib/supabase/server');
  const sb = await createClient();
  return earnTokensWithClient(sb, patientId, action, opts);
}
