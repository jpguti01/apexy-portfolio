import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { MessageStatus, TriggerType } from './types'

export interface SpecialistMessageRow {
  id: string
  trigger_type: TriggerType
  draft_content: string
  final_content: string | null
  status: MessageStatus
  created_at: string
  sent_at: string | null
  seen_at: string | null
}

type SpecialistMessageDraftQueryRow = SpecialistMessageRow & {
  patient_id: string
  patient?: {
    profiles?: { name?: string | null } | Array<{ name?: string | null }> | null
  } | Array<{
    profiles?: { name?: string | null } | Array<{ name?: string | null }> | null
  }> | null
}

export async function listDoctorDrafts(
  supabase: SupabaseClient<Database>,
  doctorId: string,
): Promise<Array<SpecialistMessageRow & { patient_name: string | null; patient_id: string }>> {
  const { data } = await supabase
    .from('specialist_messages')
    .select(
      `id, trigger_type, draft_content, final_content, status, created_at, sent_at, seen_at, patient_id,
       patient:patients(profiles:profile_id(name))`,
    )
    .eq('doctor_id', doctorId)
    .eq('status', 'draft')
    .order('created_at', { ascending: false })
    .limit(50)

  return ((data ?? []) as SpecialistMessageDraftQueryRow[]).map((r) => {
    const patient = Array.isArray(r.patient) ? r.patient[0] : r.patient
    const profiles = patient?.profiles
      ? Array.isArray(patient.profiles)
        ? patient.profiles[0]
        : patient.profiles
      : null
    return {
      id: r.id,
      trigger_type: r.trigger_type as TriggerType,
      draft_content: r.draft_content,
      final_content: r.final_content,
      status: r.status as MessageStatus,
      created_at: r.created_at,
      sent_at: r.sent_at,
      seen_at: r.seen_at,
      patient_id: r.patient_id,
      patient_name: profiles?.name ?? null,
    }
  })
}

export async function listPatientMessages(
  supabase: SupabaseClient<Database>,
  patientId: string,
  limit = 20,
): Promise<SpecialistMessageRow[]> {
  const { data } = await supabase
    .from('specialist_messages')
    .select(
      'id, trigger_type, draft_content, final_content, status, created_at, sent_at, seen_at',
    )
    .eq('patient_id', patientId)
    .in('status', ['sent', 'seen'])
    .order('sent_at', { ascending: false })
    .limit(limit)

  return (data ?? []).map((r) => ({
    id: r.id,
    trigger_type: r.trigger_type as TriggerType,
    draft_content: r.draft_content,
    final_content: r.final_content,
    status: r.status as MessageStatus,
    created_at: r.created_at,
    sent_at: r.sent_at,
    seen_at: r.seen_at,
  }))
}

export async function getLatestUnseenMessage(
  supabase: SupabaseClient<Database>,
  patientId: string,
): Promise<SpecialistMessageRow | null> {
  const { data } = await supabase
    .from('specialist_messages')
    .select(
      'id, trigger_type, draft_content, final_content, status, created_at, sent_at, seen_at',
    )
    .eq('patient_id', patientId)
    .eq('status', 'sent')
    .order('sent_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!data) return null
  return {
    id: data.id,
    trigger_type: data.trigger_type as TriggerType,
    draft_content: data.draft_content,
    final_content: data.final_content,
    status: data.status as MessageStatus,
    created_at: data.created_at,
    sent_at: data.sent_at,
    seen_at: data.seen_at,
  }
}
