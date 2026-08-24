// Marketplace Sprint 7 — Weekly recap aggregations per doctor.
// Roda 1x/sem (cron domingo 11h UTC). Pula doctors sem plano de agentes ativo
// e sem atividade recente (drafts/aprovações/sends).

import type { SupabaseClient } from '@supabase/supabase-js';
import { untyped } from '@/lib/supabase/untyped';
import { getActiveAgentSubscriberDoctorIds } from '@/lib/agents/plan-eligibility';

export interface RecapStats {
  /** Drafts criados pelos agentes nos últimos 7d */
  draftsCreated: number;
  /** Drafts aprovados ou editados+aprovados */
  draftsApproved: number;
  /** Drafts rejeitados pelo doctor */
  draftsRejected: number;
  /** Mensagens efetivamente enviadas pelo Evolution */
  sentCount: number;
  /** Tentativas de envio que falharam */
  sendFailed: number;
  /** Drafts esperando review (pending agora) */
  pendingNow: number;
  /** Approval rate em % (approved+edited+sent / total) */
  approvalRate: number;
  /** Send success rate em % (sent / sent+failed) */
  sendSuccessRate: number;
  /** Top agent (template_kind com mais drafts) */
  topAgent: string | null;
  topAgentCount: number;
}

export interface DoctorRecapEntry {
  doctorId: string;
  email: string;
  doctorName: string;
  stats: RecapStats;
  /** True se vale enviar email (atividade > 0 OU pending > 0) */
  shouldSend: boolean;
}

const WINDOW_DAYS = 7;

/**
 * Coleta doctors com Pro/Master ativo ou add-on legado Assistente + aggregations 7d.
 * Retorna entries — caller decide quem mandar email pra (filtra shouldSend).
 */
export async function getMarketplaceWeeklyRecapEntries(
  supabase: SupabaseClient,
): Promise<DoctorRecapEntry[]> {
  const cutoffIso = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
  const sbAny = untyped(supabase);

  // 1. Doctors com Pro/Master ativo ou add-on legado Assistente.
  const activeDoctorIds = await getActiveAgentSubscriberDoctorIds(supabase);
  if (activeDoctorIds.size === 0) return [];

  // 2. Approvals dos últimos 7d
  type ApprovalRow = {
    doctor_id: string;
    template_kind: string;
    status: 'pending' | 'approved' | 'edited' | 'rejected' | 'sent' | 'failed';
  };
  const { data: approvalRows } = await sbAny
    .from('agent_approvals')
    .select('doctor_id, template_kind, status')
    .gte('created_at', cutoffIso)
    .limit(10000);
  const approvals = (approvalRows as ApprovalRow[] | null) ?? [];

  // 3. Pending now (sem cutoff — quer saber backlog)
  type PendingRow = { doctor_id: string };
  const { data: pendingRows } = await sbAny
    .from('agent_approvals')
    .select('doctor_id')
    .eq('status', 'pending')
    .is('archived_at', null)
    .limit(5000);
  const pendingMap = new Map<string, number>();
  for (const p of (pendingRows as PendingRow[] | null) ?? []) {
    pendingMap.set(p.doctor_id, (pendingMap.get(p.doctor_id) ?? 0) + 1);
  }

  // 4. Doctors → emails via profiles
  type DoctorRow = { id: string; profile_id: string };
  const { data: docRows } = await sbAny
    .from('doctors')
    .select('id, profile_id')
    .in('id', Array.from(activeDoctorIds))
    .limit(2000);
  const doctors = (docRows as DoctorRow[] | null) ?? [];
  const profileIds = doctors.map((d) => d.profile_id);

  type ProfileRow = { id: string; user_id: string; name: string | null };
  const { data: profRows } = await sbAny
    .from('profiles')
    .select('id, user_id, name')
    .in('id', profileIds);
  const profiles = (profRows as ProfileRow[] | null) ?? [];
  const profileById = new Map(profiles.map((p) => [p.id, p]));

  // Auth emails (precisa admin client — caller passa pra cá)
  // Vamos resolver emails via auth.admin.getUserById no caller pra ter o admin client.

  // 5. Agrupa approvals por doctor + template_kind
  const byDoctor = new Map<string, ApprovalRow[]>();
  for (const a of approvals) {
    if (!byDoctor.has(a.doctor_id)) byDoctor.set(a.doctor_id, []);
    byDoctor.get(a.doctor_id)!.push(a);
  }

  const entries: DoctorRecapEntry[] = [];
  for (const doctor of doctors) {
    const docApprovals = byDoctor.get(doctor.id) ?? [];
    const stats = aggregateStats(docApprovals);
    stats.pendingNow = pendingMap.get(doctor.id) ?? 0;

    const profile = profileById.get(doctor.profile_id);
    if (!profile) continue;

    const totalActivity = stats.draftsCreated + stats.pendingNow;
    entries.push({
      doctorId: doctor.id,
      email: '', // filled by caller via auth.admin
      doctorName: profile.name ?? 'Profissional',
      stats,
      shouldSend: totalActivity > 0,
    });
  }

  return entries;
}

function aggregateStats(approvals: { template_kind: string; status: string }[]): RecapStats {
  let drafts = 0;
  let approved = 0;
  let rejected = 0;
  let sent = 0;
  let failed = 0;
  const byKind = new Map<string, number>();

  for (const a of approvals) {
    drafts++;
    byKind.set(a.template_kind, (byKind.get(a.template_kind) ?? 0) + 1);
    if (a.status === 'approved' || a.status === 'edited') approved++;
    if (a.status === 'sent') {
      approved++;
      sent++;
    }
    if (a.status === 'rejected') rejected++;
    if (a.status === 'failed') failed++;
  }

  let topAgent: string | null = null;
  let topAgentCount = 0;
  for (const [k, c] of byKind) {
    if (c > topAgentCount) {
      topAgent = k;
      topAgentCount = c;
    }
  }

  const approvalRate = drafts > 0 ? Math.round((approved / drafts) * 100) : 0;
  const sendDenom = sent + failed;
  const sendSuccessRate = sendDenom > 0 ? Math.round((sent / sendDenom) * 100) : 0;

  return {
    draftsCreated: drafts,
    draftsApproved: approved,
    draftsRejected: rejected,
    sentCount: sent,
    sendFailed: failed,
    pendingNow: 0, // filled by caller
    approvalRate,
    sendSuccessRate,
    topAgent,
    topAgentCount,
  };
}

export { WINDOW_DAYS };
