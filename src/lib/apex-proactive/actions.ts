// src/lib/apex-proactive/actions.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type { Tier } from './types';
import { autonomousAllowed } from './tier-policy';

const MAX_AUTONOMOUS_PER_DAY = 1;

export function canApplyAutonomous(tier: Tier, counts: { autonomousLast24h: number }): boolean {
  if (!autonomousAllowed(tier)) return false;
  return counts.autonomousLast24h < MAX_AUTONOMOUS_PER_DAY;
}

export function computeUndoDeadline(appliedAt: Date): Date {
  return new Date(appliedAt.getTime() + 24 * 3600_000);
}

export interface AutonomousActionArgs {
  eventId: string;
  patientId: string;
  actionType: 'meal_swap' | 'exercise_swap' | 'intensity_reduce';
  targetRef: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  reason: string;
}

export async function recordAutonomousAction(
  supabase: SupabaseClient<Database>,
  args: AutonomousActionArgs
): Promise<{ id: string } | { error: string }> {
  const applied = new Date();
  const { data, error } = await supabase
    .from('apex_proactive_actions')
    .insert({
      event_id: args.eventId,
      patient_id: args.patientId,
      action_type: args.actionType,
      target_ref: args.targetRef,
      before_json: args.before as never,
      after_json: args.after as never,
      applied_at: applied.toISOString(),
      undo_deadline: computeUndoDeadline(applied).toISOString(),
      reason: args.reason,
    })
    .select('id')
    .single();
  if (error || !data) return { error: error?.message ?? 'insert_failed' };
  return { id: data.id };
}

export async function undoAction(
  supabase: SupabaseClient<Database>,
  actionId: string
): Promise<{ ok: boolean; error?: string }> {
  const { data: row, error: e1 } = await supabase
    .from('apex_proactive_actions').select('*').eq('id', actionId).single();
  if (e1 || !row) return { ok: false, error: 'not_found' };
  if (row.undone_at) return { ok: false, error: 'already_undone' };
  if (new Date(row.undo_deadline) < new Date()) return { ok: false, error: 'deadline_passed' };

  // MVP: marca a acao como desfeita mas NAO reverte o estado do plano.
  // Reason: no MVP a acao autonoma aplica ajuste leve (flag is_apex_adjustment em meal/training);
  // esse flag expira sozinho em 24h via job. Undo clicado antes disso apenas encerra o efeito mais cedo
  // atualizando o flag para expired_at=now. Implementacao da reversao completa do swap fica na Onda 2.

  const { error: e2 } = await supabase
    .from('apex_proactive_actions')
    .update({ undone_at: new Date().toISOString() })
    .eq('id', actionId);
  if (e2) return { ok: false, error: e2.message };
  return { ok: true };
}

export interface DispatchBadCheckinArgs {
  patientId: string;
  profileName: string;
  tier: Tier;
  mood: number;
  sleepHours?: number | null;
  trained?: boolean | null;
}

// Helper unico para reagir a check-ins de mood baixo (<=2).
// 1) Renderiza mensagem empatica via Claude.
// 2) Cria o evento bad_checkin_reaction com texto Claude (bypass do template).
// 3) Se tier permitir e cap diario nao estourou, registra acao autonoma meal_swap.
//    No MVP a acao e apenas RECORDED — reversao completa do plano e Onda 2.
export async function dispatchBadCheckinReaction(
  supabase: SupabaseClient<Database>,
  args: DispatchBadCheckinArgs
): Promise<void> {
  // Imports dinamicos para evitar inicializar o cliente Anthropic no carregamento
  // do modulo (testes rodam em jsdom e o SDK throwa por seguranca em browser-like).
  const [{ createApexEvent }, { renderEmpathicReaction }] = await Promise.all([
    import('./engine'),
    import('./claude-messages'),
  ]);

  // 1. Mensagem empatica via Claude (com fallback interno).
  const claudeMsg = await renderEmpathicReaction(args.profileName, {
    mood: args.mood,
    sleep: args.sleepHours,
    trained: args.trained,
  });

  // 2. Cria o evento proativo com o texto renderizado pelo Claude.
  const event = await createApexEvent(supabase, {
    patientId: args.patientId,
    profileName: args.profileName,
    tier: args.tier,
    triggerType: 'bad_checkin_reaction',
    payload: {
      mood: args.mood,
      sleep: args.sleepHours ?? null,
      trained: args.trained ?? null,
    },
    claudeRendered: { ...claudeMsg, cta_label: 'Desfazer', cta_href: '' },
  });

  if (event.status !== 'delivered' || !event.id) return;

  // 3. Cap diario de acoes autonomas.
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count } = await supabase
    .from('apex_proactive_actions')
    .select('id', { count: 'exact', head: true })
    .eq('patient_id', args.patientId)
    .gte('applied_at', since);
  const autonomousLast24h = count ?? 0;

  // 4. Se permitido pelo tier + cap, registra meal_swap (MVP: apenas RECORDED).
  if (canApplyAutonomous(args.tier, { autonomousLast24h })) {
    const { data: meals } = await supabase
      .from('nutrition_plan_meals')
      .select('id, nutrition_plans!inner(patient_id)')
      .eq('nutrition_plans.patient_id', args.patientId)
      .limit(1);
    const mealId = meals?.[0]?.id;
    if (mealId) {
      const today = new Date().toISOString().slice(0, 10);
      await recordAutonomousAction(supabase, {
        eventId: event.id,
        patientId: args.patientId,
        actionType: 'meal_swap',
        targetRef: `nutrition_plan_meals:${mealId}`,
        before: { mealId },
        after: { mealId, adjusted: true, date: today },
        reason: 'bad_checkin_low_mood',
      });
    }
  }
}
