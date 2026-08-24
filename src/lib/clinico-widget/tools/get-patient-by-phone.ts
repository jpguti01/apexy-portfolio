import { z } from 'zod';
import type { ToolContext, ToolResult } from './types';

export const getPatientByPhoneInput = z.object({
  phone: z.string().min(1),
});

export type GetPatientByPhoneInput = z.infer<typeof getPatientByPhoneInput>;

export type PatientByPhoneOutput = {
  patientId: string;
  profileId: string;
  name: string;
  phone: string;
} | null;

export function normalizePhone(raw: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('+')) return '+' + trimmed.slice(1).replace(/\D/g, '');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10 || digits.length === 11) return '+55' + digits;
  if (digits.length === 12 || digits.length === 13) return '+' + digits;
  return '+' + digits;
}

export async function getPatientByPhone(
  raw: GetPatientByPhoneInput,
  ctx: ToolContext,
): Promise<ToolResult<PatientByPhoneOutput>> {
  const phone = normalizePhone(raw.phone);
  if (!phone) return { ok: false, error: 'phone inválido' };

  const { data: profile, error: pErr } = await ctx.supabase
    .from('profiles')
    .select('id, name, phone')
    .eq('phone', phone)
    .maybeSingle();

  if (pErr) return { ok: false, error: `lookup profile falhou: ${pErr.message}` };
  if (!profile) return { ok: true, data: null };

  let q = ctx.supabase
    .from('patients')
    .select('id, profile_id, assigned_doctor_id')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(1);

  if (ctx.role === 'doctor' && ctx.doctorId) {
    q = q.eq('assigned_doctor_id', ctx.doctorId);
  }

  const { data: patient, error: ptErr } = await q.maybeSingle();
  if (ptErr) return { ok: false, error: `lookup patient falhou: ${ptErr.message}` };
  if (!patient) return { ok: true, data: null };

  return {
    ok: true,
    data: {
      patientId: patient.id,
      profileId: profile.id,
      name: (profile as { name: string }).name ?? 'Paciente',
      phone: (profile as { phone: string }).phone ?? phone,
    },
  };
}

export const GET_PATIENT_BY_PHONE_TOOL = {
  name: 'get_patient_by_phone',
  description:
    'Busca paciente cadastrado pelo número de telefone. Use no início da conversa pra identificar o paciente do contato do Chatwoot.',
  input_schema: {
    type: 'object' as const,
    properties: {
      phone: {
        type: 'string',
        description: 'Número de telefone com DDD; aceita formato internacional ou nacional',
      },
    },
    required: ['phone'],
  },
} as const;
