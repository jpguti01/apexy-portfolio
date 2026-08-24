import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export type TbybStatus = 'active' | 'review' | 'approved' | 'rejected' | 'expired';
export type TbybRole = 'patient' | 'apex' | 'system';

export interface TbybSession {
  id: string;
  brief_id: string | null;
  doctor_id: string;
  patient_id: string | null;
  anon_session_id: string | null;
  status: TbybStatus;
  started_at: string;
  message_count: number;
  max_messages: number;
  max_duration_min: number;
  summary: string | null;
  reviewed_at: string | null;
}

export interface TbybMessage {
  id: string;
  session_id: string;
  role: TbybRole;
  content: string;
  created_at: string;
}

export async function createSession(
  supabase: SupabaseClient,
  input: {
    brief_id?: string | null;
    doctor_id: string;
    patient_id?: string | null;
    anon_session_id?: string | null;
  },
): Promise<TbybSession> {
  const { data, error } = await supabase
    .from('tbyb_sessions')
    .insert({
      brief_id: input.brief_id ?? null,
      doctor_id: input.doctor_id,
      patient_id: input.patient_id ?? null,
      anon_session_id: input.anon_session_id ?? null,
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(`session_insert_failed: ${error?.message}`);
  return data as TbybSession;
}

export async function getSession(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<TbybSession | null> {
  const { data } = await supabase
    .from('tbyb_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle();
  return (data ?? null) as TbybSession | null;
}

export async function listSessionMessages(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<TbybMessage[]> {
  const { data } = await supabase
    .from('tbyb_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });
  return (data ?? []) as TbybMessage[];
}

export async function appendMessage(
  supabase: SupabaseClient,
  sessionId: string,
  role: TbybRole,
  content: string,
): Promise<TbybMessage> {
  const { data, error } = await supabase
    .from('tbyb_messages')
    .insert({ session_id: sessionId, role, content })
    .select('*')
    .single();
  if (error || !data) throw new Error(`message_insert_failed: ${error?.message}`);
  // Incrementa contador (apenas messages do paciente)
  if (role === 'patient') {
    const { error: rpcErr } = await supabase.rpc('increment_tbyb_message_count', {
      p_session: sessionId,
    });
    if (rpcErr) {
      // Fallback read-modify-write
      const { data: cur } = await supabase
        .from('tbyb_sessions')
        .select('message_count')
        .eq('id', sessionId)
        .maybeSingle();
      if (cur) {
        await supabase
          .from('tbyb_sessions')
          .update({ message_count: (cur.message_count ?? 0) + 1 })
          .eq('id', sessionId);
      }
    }
  }
  return data as TbybMessage;
}

export function isLimitReached(s: TbybSession): boolean {
  if (s.message_count >= s.max_messages) return true;
  const startedMs = new Date(s.started_at).getTime();
  const elapsedMin = (Date.now() - startedMs) / 60_000;
  if (elapsedMin >= s.max_duration_min) return true;
  return false;
}

export async function transitionToReview(
  supabase: SupabaseClient,
  sessionId: string,
  summary: string,
): Promise<void> {
  const { error } = await supabase
    .from('tbyb_sessions')
    .update({
      status: 'review',
      summary: summary.slice(0, 2000),
    })
    .eq('id', sessionId)
    .eq('status', 'active'); // só transita se ainda ativa
  if (error) throw new Error(`transition_failed: ${error.message}`);
}

export async function recordOutcome(
  supabase: SupabaseClient,
  sessionId: string,
  decision: 'approved' | 'rejected',
  doctorNote: string | null,
): Promise<void> {
  const { error: outcomeErr } = await supabase
    .from('tbyb_outcomes')
    .insert({ session_id: sessionId, decision, doctor_note: doctorNote });
  if (outcomeErr) throw new Error(`outcome_insert_failed: ${outcomeErr.message}`);

  const { error: statusErr } = await supabase
    .from('tbyb_sessions')
    .update({ status: decision, reviewed_at: new Date().toISOString() })
    .eq('id', sessionId)
    .eq('status', 'review');
  if (statusErr) throw new Error(`status_update_failed: ${statusErr.message}`);
}

export interface DoctorPendingLead {
  session_id: string;
  patient_first_name: string | null;
  goal: string | null;
  message_count: number;
  started_at: string;
  status: TbybStatus;
}

export async function listDoctorPendingLeads(
  supabase: SupabaseClient,
  doctorId: string,
  limit = 20,
): Promise<DoctorPendingLead[]> {
  const { data } = await supabase
    .from('tbyb_sessions')
    .select(
      `
      id, status, started_at, message_count, patient_id,
      brief:matchmaking_briefs ( goal ),
      patient:profiles ( name )
    `,
    )
    .eq('doctor_id', doctorId)
    .in('status', ['review', 'active'])
    .order('started_at', { ascending: false })
    .limit(limit);

  return (data ?? []).map((row: Record<string, unknown>) => {
    const briefRaw = row.brief as { goal?: string } | { goal?: string }[] | null | undefined;
    const brief = Array.isArray(briefRaw) ? briefRaw[0] : briefRaw;
    const patientRaw = row.patient as { name?: string } | { name?: string }[] | null | undefined;
    const patient = patientRaw
      ? Array.isArray(patientRaw)
        ? patientRaw[0]
        : patientRaw
      : null;
    const fullName = patient?.name ?? null;
    const firstName = fullName ? fullName.split(' ')[0] : null;
    return {
      session_id: row.id as string,
      patient_first_name: firstName,
      goal: brief?.goal ?? null,
      message_count: row.message_count as number,
      started_at: row.started_at as string,
      status: row.status as TbybStatus,
    };
  });
}
