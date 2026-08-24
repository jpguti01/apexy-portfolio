import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface BriefInput {
  specialty: 'nutricionista' | 'personal_trainer' | 'medico' | 'psicologo' | 'fisioterapeuta';
  goal: string;
  restrictions?: string | null;
  preferences?: string | null;
  city?: string | null;
  consultation_mode?: 'online' | 'presencial' | 'any' | null;
  budget_max_cents?: number | null;
  patient_id?: string | null;
  anon_session_id?: string | null;
}

export interface DoctorMatch {
  doctor_id: string;
  score: number;
  rank: number;
  reason: string;
}

export async function createBrief(
  supabase: SupabaseClient,
  input: BriefInput,
): Promise<{ id: string }> {
  const { data, error } = await supabase
    .from('matchmaking_briefs')
    .insert({
      specialty: input.specialty,
      goal: input.goal,
      restrictions: input.restrictions ?? null,
      preferences: input.preferences ?? null,
      city: input.city ?? null,
      consultation_mode: input.consultation_mode ?? null,
      budget_max_cents: input.budget_max_cents ?? null,
      patient_id: input.patient_id ?? null,
      anon_session_id: input.anon_session_id ?? null,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error(`brief_insert_failed: ${error?.message}`);
  return { id: data.id };
}

export async function persistMatches(
  supabase: SupabaseClient,
  briefId: string,
  matches: DoctorMatch[],
): Promise<void> {
  if (matches.length === 0) return;
  const { error } = await supabase
    .from('matchmaking_matches')
    .insert(
      matches.map((m) => ({
        brief_id: briefId,
        doctor_id: m.doctor_id,
        score: m.score,
        rank: m.rank,
        reason: m.reason,
      })),
    );
  if (error) throw new Error(`matches_insert_failed: ${error.message}`);
}

export interface DoctorLeadInfo {
  brief_id: string;
  match_id: string;
  score: number;
  reason: string;
  goal: string;
  city: string | null;
  consultation_mode: string | null;
  patient_first_name: string | null;
  created_at: string;
  viewed_at: string | null;
  contacted_at: string | null;
}

export async function listDoctorLeads(
  supabase: SupabaseClient,
  doctorId: string,
  opts: { limit?: number; sinceDays?: number } = {},
): Promise<DoctorLeadInfo[]> {
  const limit = opts.limit ?? 5;
  const sinceDays = opts.sinceDays ?? 30;
  const since = new Date(Date.now() - sinceDays * 86400_000).toISOString();

  const { data } = await supabase
    .from('matchmaking_matches')
    .select(`
      id, score, reason, viewed_at, contacted_at, created_at,
      brief:matchmaking_briefs!inner (
        id, goal, city, consultation_mode, patient_id,
        patient:profiles ( name )
      )
    `)
    .eq('doctor_id', doctorId)
    .gte('created_at', since)
    .order('score', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  return (data ?? []).map((row: Record<string, unknown>) => {
    const brief = Array.isArray(row.brief) ? row.brief[0] : row.brief;
    const patient = brief?.patient
      ? Array.isArray(brief.patient) ? brief.patient[0] : brief.patient
      : null;
    const fullName = patient?.name ?? null;
    const firstName = fullName ? fullName.split(' ')[0] : null;
    return {
      brief_id: brief?.id ?? '',
      match_id: row.id,
      score: row.score,
      reason: row.reason,
      goal: brief?.goal ?? '',
      city: brief?.city ?? null,
      consultation_mode: brief?.consultation_mode ?? null,
      patient_first_name: firstName,
      created_at: row.created_at,
      viewed_at: row.viewed_at,
      contacted_at: row.contacted_at,
    } as DoctorLeadInfo;
  });
}
