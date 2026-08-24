import { z } from 'zod';
import type { ToolContext, ToolResult } from './types';

export const getActivePlanInput = z.object({
  patient_id: z.string().uuid(),
});

export type GetActivePlanInput = z.infer<typeof getActivePlanInput>;

export type ActivePlanMeal = {
  mealType: string;
  time: string | null;
  foods: unknown[];
};

export type ActivePlan = {
  id: string;
  title: string;
  validFrom: string;
  validUntil: string | null;
  meals: ActivePlanMeal[];
} | null;

export async function getActivePlan(
  raw: GetActivePlanInput,
  ctx: ToolContext,
): Promise<ToolResult<ActivePlan>> {
  if (raw.patient_id !== ctx.sessionPatientId) {
    return { ok: false, error: 'patient_id fora do escopo desta conversa' };
  }

  const today = new Date().toISOString().split('T')[0];
  const { data: plans, error } = await ctx.supabase
    .from('nutrition_plans')
    .select('id, title, valid_from, valid_until')
    .eq('patient_id', raw.patient_id)
    .lte('valid_from', today)
    .or(`valid_until.is.null,valid_until.gte.${today}`)
    .order('valid_from', { ascending: false })
    .limit(1);

  if (error) return { ok: false, error: `query plano falhou: ${error.message}` };

  const plan = (plans ?? [])[0] as
    | { id: string; title: string; valid_from: string; valid_until: string | null }
    | undefined;

  if (!plan) return { ok: true, data: null };

  const { data: meals, error: mErr } = await ctx.supabase
    .from('nutrition_plan_meals')
    .select('meal_type, time, foods_json')
    .eq('plan_id', plan.id)
    .order('time', { ascending: true });

  if (mErr) return { ok: false, error: `query meals falhou: ${mErr.message}` };

  return {
    ok: true,
    data: {
      id: plan.id,
      title: plan.title,
      validFrom: plan.valid_from,
      validUntil: plan.valid_until,
      meals: ((meals ?? []) as Array<{ meal_type: string; time: string | null; foods_json: unknown[] }>).map(
        (m) => ({ mealType: m.meal_type, time: m.time, foods: m.foods_json ?? [] }),
      ),
    },
  };
}

export const GET_ACTIVE_PLAN_TOOL = {
  name: 'get_active_plan',
  description:
    'Retorna o plano nutricional vigente do paciente com refeições. Null se nenhum plano cobrir a data de hoje.',
  input_schema: {
    type: 'object' as const,
    properties: {
      patient_id: { type: 'string', description: 'UUID do paciente (da session)' },
    },
    required: ['patient_id'],
  },
} as const;
