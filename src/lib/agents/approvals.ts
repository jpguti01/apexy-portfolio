import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { untyped } from '@/lib/supabase/untyped';

export type ApprovalKind = 'whatsapp_message' | 'plan_draft' | 'report';
export type ApprovalStatus = 'pending' | 'approved' | 'edited' | 'rejected' | 'sent' | 'failed';

export interface ApprovalDraft {
  agent_run_id: string;
  doctor_id: string;
  patient_id?: string | null;
  template_kind: string;
  kind: ApprovalKind;
  draft_text?: string | null;
  draft_json?: Record<string, unknown> | null;
  context_summary?: string | null;
}

/**
 * Cria um item de aprovação pendente. Doctor revisa via /doctor/aprovacoes
 * e aprova/edita/recusa.
 */
export async function createApproval(
  sb: SupabaseClient<Database>,
  draft: ApprovalDraft,
): Promise<{ id: string } | { error: string }> {
  type Inserted = { id: string };
  const sbAny = sb as unknown as {
    from: (t: string) => {
      insert: (d: Record<string, unknown>) => {
        select: (c: string) => {
          single: () => Promise<{ data: Inserted | null; error: { message: string } | null }>;
        };
      };
    };
  };
  const { data, error } = await sbAny
    .from('agent_approvals')
    .insert({
      agent_run_id: draft.agent_run_id,
      doctor_id: draft.doctor_id,
      patient_id: draft.patient_id ?? null,
      template_kind: draft.template_kind,
      kind: draft.kind,
      draft_text: draft.draft_text ?? null,
      draft_json: draft.draft_json ?? null,
      context_summary: draft.context_summary ?? null,
    })
    .select('id')
    .single();
  if (error || !data) return { error: error?.message ?? 'insert_failed' };
  return { id: data.id };
}

export interface PendingApproval {
  id: string;
  template_kind: string;
  kind: ApprovalKind;
  draft_text: string | null;
  context_summary: string | null;
  patient_id: string | null;
  patient_name: string | null;
  created_at: string;
  expires_at: string;
  is_demo?: boolean;
}

/**
 * Lista pendentes do doctor com nome do paciente (join leve).
 */
export async function listPendingApprovals(
  sb: SupabaseClient<Database>,
  doctorId: string,
): Promise<PendingApproval[]> {
  type Row = {
    id: string;
    template_kind: string;
    kind: ApprovalKind;
    draft_text: string | null;
    context_summary: string | null;
    patient_id: string | null;
    created_at: string;
    expires_at: string;
  };
  const sbAny = sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          eq: (col: string, val: unknown) => {
            order: (c: string, o: { ascending: boolean }) => Promise<{ data: Row[] | null }>;
          };
        };
      };
    };
  };
  const { data } = await sbAny
    .from('agent_approvals')
    .select('id, template_kind, kind, draft_text, context_summary, patient_id, created_at, expires_at')
    .eq('doctor_id', doctorId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  const rows = data ?? [];
  const patientIds = rows.map((r) => r.patient_id).filter((x): x is string => !!x);
  let nameMap = new Map<string, string | null>();
  if (patientIds.length > 0) {
    const { data: patientsRaw } = await untyped(sb)
      .from('patients')
      .select('id, profile_id')
      .in('id', patientIds);
    const patients = (patientsRaw ?? []) as { id: string; profile_id: string }[];
    const profileIds = patients.map((p) => p.profile_id);
    if (profileIds.length > 0) {
      const profileRes = await (sb as unknown as {
        from: (t: string) => {
          select: (c: string) => {
            in: (col: string, vals: unknown[]) => Promise<{ data: { id: string; name: string | null }[] | null }>;
          };
        };
      })
        .from('profiles')
        .select('id, name')
        .in('id', profileIds);
      const profMap = new Map<string, string | null>((profileRes.data ?? []).map((p) => [p.id, p.name]));
      nameMap = new Map(patients.map((p) => [p.id, profMap.get(p.profile_id) ?? null]));
    }
  }

  return rows.map((r) => ({
    id: r.id,
    template_kind: r.template_kind,
    kind: r.kind,
    draft_text: r.draft_text,
    context_summary: r.context_summary,
    patient_id: r.patient_id,
    patient_name: r.patient_id ? nameMap.get(r.patient_id) ?? null : null,
    created_at: r.created_at,
    expires_at: r.expires_at,
  }));
}

export function buildDemoPendingApprovals(now = new Date()): PendingApproval[] {
  const isoAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
  const isoAhead = (hours: number) => new Date(now.getTime() + hours * 3_600_000).toISOString();

  return [
    {
      id: 'demo-approval-analise-adesao',
      template_kind: 'analise_adesao',
      kind: 'report',
      draft_text:
        'Ana manteve 86% de aderência nos últimos 7 dias. O almoço de hoje ficou acima da meta de gordura em 11g, mas a média semanal segue dentro do alvo. Sugestão: manter plano atual e trocar o lanche pré-treino por uma opção com menos castanhas nos dias sem corrida.',
      context_summary: 'Apex Vision cruzou refeições, check-ins e meta semanal.',
      patient_id: 'demo-ana',
      patient_name: 'Ana Carolina Pereira',
      created_at: isoAgo(18),
      expires_at: isoAhead(22),
      is_demo: true,
    },
    {
      id: 'demo-approval-rascunho-plano',
      template_kind: 'rascunho_plano',
      kind: 'plan_draft',
      draft_text:
        'Rascunho de ajuste para Roberto: reduzir carboidrato no jantar para 30-35g, manter proteína em 32g e incluir fibra solúvel no lanche da tarde. Revisar glicemia pós-prandial em 7 dias antes de novo corte calórico.',
      context_summary: 'Paciente DM2 com melhora de glicemia, mas jantar ainda gera picos.',
      patient_id: 'demo-roberto',
      patient_name: 'Roberto Lima Souza',
      created_at: isoAgo(42),
      expires_at: isoAhead(30),
      is_demo: true,
    },
    {
      id: 'demo-approval-reengajamento',
      template_kind: 'reengajamento',
      kind: 'whatsapp_message',
      draft_text:
        'Oi Julia, vi que você completou os treinos, mas ficou dois dias sem registrar refeições. Quer me mandar uma foto do jantar de hoje? Assim eu ajusto sem mexer no que está funcionando.',
      context_summary: 'Whisper sugeriu contato curto após queda de registros alimentares.',
      patient_id: 'demo-julia',
      patient_name: 'Julia Marques Rocha',
      created_at: isoAgo(75),
      expires_at: isoAhead(18),
      is_demo: true,
    },
  ];
}

export async function approveApproval(
  sb: SupabaseClient<Database>,
  approvalId: string,
  editedText?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sbAny = sb as unknown as {
    from: (t: string) => {
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
  const status = editedText ? 'edited' : 'approved';
  const { error } = await sbAny
    .from('agent_approvals')
    .update({
      status,
      reviewed_at: new Date().toISOString(),
      edited_text: editedText ?? null,
    })
    .eq('id', approvalId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function rejectApproval(
  sb: SupabaseClient<Database>,
  approvalId: string,
  reason?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sbAny = sb as unknown as {
    from: (t: string) => {
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
  const { error } = await sbAny
    .from('agent_approvals')
    .update({
      status: 'rejected',
      reviewed_at: new Date().toISOString(),
      reject_reason: reason ?? null,
    })
    .eq('id', approvalId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
