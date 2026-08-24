import { z } from 'zod';
import type { ToolContext, ToolResult } from './types';

export const getRecentCheckinsInput = z.object({
  patient_id: z.string().uuid(),
  days: z.number().int().min(1).max(90).optional(),
});

export type GetRecentCheckinsInput = z.infer<typeof getRecentCheckinsInput>;

export type CheckinEntry = {
  date: string;
  weightKg: number | null;
  mood: number | null;
  trained: boolean | null;
  sleepHours: number | null;
  source: string | null;
};

export async function getRecentCheckins(
  raw: GetRecentCheckinsInput,
  ctx: ToolContext,
): Promise<ToolResult<CheckinEntry[]>> {
  if (raw.patient_id !== ctx.sessionPatientId) {
    return { ok: false, error: 'patient_id fora do escopo desta conversa' };
  }

  const days = raw.days ?? 14;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];

  const { data, error } = await ctx.supabase
    .from('daily_checkins')
    .select('date, weight_kg, mood, trained, sleep_hours, source')
    .eq('patient_id', raw.patient_id)
    .gte('date', since)
    .order('date', { ascending: false })
    .limit(days);

  if (error) return { ok: false, error: `query falhou: ${error.message}` };

  const rows = (data ?? []) as Array<{
    date: string;
    weight_kg: number | null;
    mood: number | null;
    trained: boolean | null;
    sleep_hours: number | null;
    source: string | null;
  }>;

  return {
    ok: true,
    data: rows.map((r) => ({
      date: r.date,
      weightKg: r.weight_kg,
      mood: r.mood,
      trained: r.trained,
      sleepHours: r.sleep_hours,
      source: r.source,
    })),
  };
}

export const GET_RECENT_CHECKINS_TOOL = {
  name: 'get_recent_checkins',
  description:
    'Lista check-ins diários recentes do paciente (peso, humor, treino, sono). Default 14 dias; máximo 90.',
  input_schema: {
    type: 'object' as const,
    properties: {
      patient_id: { type: 'string', description: 'UUID do paciente (da session)' },
      days: { type: 'number', description: 'Janela em dias (default 14, máximo 90)' },
    },
    required: ['patient_id'],
  },
} as const;
