import { z } from 'zod';
import type { ToolContext, ToolResult } from './types';

export const getAppointmentsInput = z.object({
  patient_id: z.string().uuid(),
  limit: z.number().int().min(1).max(20).optional(),
});

export type GetAppointmentsInput = z.infer<typeof getAppointmentsInput>;

export type AppointmentEntry = {
  id: string;
  date: string;
  time: string | null;
  status: string;
  type: string | null;
};

export type AppointmentsResult = {
  upcoming: AppointmentEntry[];
  past: AppointmentEntry[];
};

type AppointmentRow = {
  id: string;
  status: string;
  type: string | null;
  available_slots: { date: string; time: string | null } | null;
};

function flatten(rows: AppointmentRow[]): AppointmentEntry[] {
  return rows
    .filter((r) => r.available_slots?.date)
    .map((r) => ({
      id: r.id,
      date: r.available_slots!.date,
      time: r.available_slots!.time ?? null,
      status: r.status,
      type: r.type,
    }));
}

export async function getAppointments(
  raw: GetAppointmentsInput,
  ctx: ToolContext,
): Promise<ToolResult<AppointmentsResult>> {
  if (raw.patient_id !== ctx.sessionPatientId) {
    return { ok: false, error: 'patient_id fora do escopo desta conversa' };
  }

  const today = new Date().toISOString().split('T')[0];
  const limit = raw.limit ?? 5;

  const [upcomingRes, pastRes] = await Promise.all([
    ctx.supabase
      .from('appointments')
      .select('id, status, type, available_slots(date, time)')
      .eq('patient_id', raw.patient_id)
      .gte('available_slots.date', today)
      .order('available_slots(date)', { ascending: true })
      .limit(limit),
    ctx.supabase
      .from('appointments')
      .select('id, status, type, available_slots(date, time)')
      .eq('patient_id', raw.patient_id)
      .lt('available_slots.date', today)
      .order('available_slots(date)', { ascending: false })
      .limit(limit),
  ]);

  if (upcomingRes.error) {
    return { ok: false, error: `query upcoming falhou: ${upcomingRes.error.message}` };
  }
  if (pastRes.error) {
    return { ok: false, error: `query past falhou: ${pastRes.error.message}` };
  }

  const upcomingRows = (upcomingRes.data ?? []) as unknown as AppointmentRow[];
  const pastRows = (pastRes.data ?? []) as unknown as AppointmentRow[];

  const upcoming = flatten(upcomingRows);
  const past = flatten(pastRows);

  return { ok: true, data: { upcoming, past } };
}

export const GET_APPOINTMENTS_TOOL = {
  name: 'get_appointments',
  description:
    'Lista consultas do paciente separadas em upcoming e past. Default 5 de cada lado.',
  input_schema: {
    type: 'object' as const,
    properties: {
      patient_id: { type: 'string', description: 'UUID do paciente (da session)' },
      limit: { type: 'number', description: 'Limite de cada lado (default 5)' },
    },
    required: ['patient_id'],
  },
} as const;
