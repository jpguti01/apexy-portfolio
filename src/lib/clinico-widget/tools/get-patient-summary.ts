import { z } from 'zod';
import type { ToolContext, ToolResult } from './types';

export const getPatientSummaryInput = z.object({
  patient_id: z.string().uuid(),
});

export type GetPatientSummaryInput = z.infer<typeof getPatientSummaryInput>;

export type PatientSummary = {
  patientId: string;
  name: string;
  ageYears: number | null;
  goal: string | null;
  doctorName: string | null;
  activePlanTitle: string | null;
  nextAppointmentDate: string | null;
  financialStatus: 'em_dia' | 'pendencia' | 'desconhecido';
} | null;

function calcAge(birth: string | null): number | null {
  if (!birth) return null;
  const ms = Date.now() - new Date(birth).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24 * 365.25));
}

export async function getPatientSummary(
  raw: GetPatientSummaryInput,
  ctx: ToolContext,
): Promise<ToolResult<PatientSummary>> {
  if (raw.patient_id !== ctx.sessionPatientId) {
    return { ok: false, error: 'patient_id fora do escopo desta conversa' };
  }

  const { data: patient } = await ctx.supabase
    .from('patients')
    .select('id, birth_date, goal, assigned_doctor_id, profile_id')
    .eq('id', raw.patient_id)
    .maybeSingle();

  if (!patient) return { ok: true, data: null };

  const { data: profile } = await ctx.supabase
    .from('profiles')
    .select('name')
    .eq('id', patient.profile_id)
    .maybeSingle();

  let doctorName: string | null = null;
  if (patient.assigned_doctor_id) {
    const { data: doc } = await ctx.supabase
      .from('doctors')
      .select('profile_id')
      .eq('id', patient.assigned_doctor_id)
      .maybeSingle();
    if (doc?.profile_id) {
      const { data: docProfile } = await ctx.supabase
        .from('profiles')
        .select('name')
        .eq('id', doc.profile_id)
        .maybeSingle();
      doctorName = (docProfile as { name?: string } | null)?.name ?? null;
    }
  }

  const today = new Date().toISOString().split('T')[0];

  const { data: plans } = await ctx.supabase
    .from('nutrition_plans')
    .select('title, valid_from, valid_until')
    .eq('patient_id', raw.patient_id)
    .lte('valid_from', today)
    .or(`valid_until.is.null,valid_until.gte.${today}`)
    .order('valid_from', { ascending: false })
    .limit(1);

  const activePlan = (plans as Array<{ title: string }> | null)?.[0] ?? null;

  // appointments.date não existe direto — vem via available_slots(date)
  // Em prod, o select traz { id, status, available_slots: { date } }.
  // O mock de teste devolve { date } no nível raiz, então tentamos os dois.
  const { data: nextApts } = await ctx.supabase
    .from('appointments')
    .select('id, status, available_slots(date)')
    .eq('patient_id', raw.patient_id)
    .gte('available_slots.date', today)
    .order('available_slots(date)', { ascending: true })
    .limit(1);

  const nextApt = (nextApts as Array<{ date?: string; available_slots?: { date?: string } }> | null)?.[0] ?? null;
  const nextAppointmentDate = nextApt?.available_slots?.date ?? nextApt?.date ?? null;

  // payments não tem patient_id — join via appointments(patient_id).
  // Também não tem due_date no schema, então pendência = status overdue ou pending.
  const { data: payments } = await ctx.supabase
    .from('payments')
    .select('status, appointments!inner(patient_id)')
    .eq('appointments.patient_id', raw.patient_id);

  let financialStatus: 'em_dia' | 'pendencia' | 'desconhecido' = 'desconhecido';
  const paymentsArr = payments as Array<{ status: string }> | null;
  if (paymentsArr && paymentsArr.length > 0) {
    const overdue = paymentsArr.some((p) => p.status === 'overdue' || p.status === 'pending');
    financialStatus = overdue ? 'pendencia' : 'em_dia';
  }

  return {
    ok: true,
    data: {
      patientId: patient.id,
      name: (profile as { name?: string } | null)?.name ?? 'Paciente',
      ageYears: calcAge(patient.birth_date),
      goal: patient.goal ?? null,
      doctorName,
      activePlanTitle: activePlan?.title ?? null,
      nextAppointmentDate,
      financialStatus,
    },
  };
}

export const GET_PATIENT_SUMMARY_TOOL = {
  name: 'get_patient_summary',
  description:
    'Retorna ficha consolidada do paciente: nome, idade, objetivo, médico responsável, plano vigente, próxima consulta, status financeiro. Use no começo da conversa pra ter visão geral.',
  input_schema: {
    type: 'object' as const,
    properties: {
      patient_id: { type: 'string', description: 'UUID do paciente (da session)' },
    },
    required: ['patient_id'],
  },
} as const;
