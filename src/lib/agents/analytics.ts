// Analytics aggregations for the Marketplace Agents (Sprint 5/6/7).
// Roda em memória sobre agent_runs + agent_approvals — zero LLM, baixo custo.

import type { SupabaseClient } from '@supabase/supabase-js';
import { untyped } from '@/lib/supabase/untyped';
import { getActiveAgentSubscriberDoctorIds } from '@/lib/agents/plan-eligibility';

export interface RunAggregation {
  template_kind: string;
  total: number;
  success: number;
  failed: number;
  skipped: number;
  success_rate: number; // 0-100
  approvals_created: number;
}

export interface ApprovalAggregation {
  template_kind: string;
  total: number;
  pending: number;
  approved: number;
  edited: number;
  rejected: number;
  sent: number;
  failed: number;
  approval_rate: number; // approved+edited / total (0-100)
  send_failure_rate: number; // failed / (sent+failed) (0-100)
}

export interface AgentsOverview {
  totalAgents: number;
  enabledAgents: number;
  totalDoctors: number;
  totalAgentSubscribers: number;
}

export interface RecentFailure {
  id: string;
  doctor_id: string;
  doctor_name: string | null;
  template_kind: string;
  send_error: string;
  created_at: string;
}

export interface TimingMetrics {
  // Tempo entre o draft virar pending e o doctor agir (approve/edit/reject/send).
  // Em minutos. Null se sample size < 3.
  pendingToActionP50Min: number | null;
  pendingToActionP90Min: number | null;
  sampleSize: number;
}

export interface CobrancaConversion {
  // Drafts do agente cobranca_educada que viraram cobrança enviada / drafts totais.
  totalDrafts: number;
  sentDrafts: number;
  rejectedDrafts: number;
  conversionPct: number; // sent / total * 100
}

export interface TopDoctor {
  doctor_id: string;
  doctor_name: string | null;
  drafts_total: number;
  drafts_approved: number; // approved + edited + sent
  drafts_sent: number;
  approval_pct: number;
  last_active: string;
}

export interface AgentsAnalytics {
  overview: AgentsOverview;
  runs: RunAggregation[];
  approvals: ApprovalAggregation[];
  recentFailures: RecentFailure[];
  timing: TimingMetrics;
  cobrancaConversion: CobrancaConversion;
  topDoctors: TopDoctor[];
  windowDays: number;
}

const WINDOW_DAYS = 30;

/**
 * Roda todas as agregações em paralelo. Cap em 5000 rows por table
 * pra controlar memória/latência em volumes altos.
 */
export async function getAgentsAnalytics(
  supabase: SupabaseClient,
): Promise<AgentsAnalytics> {
  const cutoffIso = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
  const sbAny = untyped(supabase);

  type RunRow = {
    doctor_agent_id: string;
    status: 'success' | 'failed' | 'skipped' | 'running';
    started_at: string;
    approvals_created: number | null;
  };
  type ApprovalRow = {
    template_kind: string;
    status: 'pending' | 'approved' | 'edited' | 'rejected' | 'sent' | 'failed';
    doctor_id: string;
    send_error: string | null;
    created_at: string;
    updated_at: string;
  };
  type DoctorAgentRow = {
    id: string;
    doctor_id: string;
    template_kind: string;
    enabled: boolean;
  };

  const [runsRes, approvalsRes, doctorAgentsRes, agentSubscriberDoctorIds] = await Promise.all([
    sbAny.from('agent_runs').select('doctor_agent_id, status, started_at, approvals_created').gte('started_at', cutoffIso).limit(5000),
    sbAny.from('agent_approvals').select('template_kind, status, doctor_id, send_error, created_at, updated_at').gte('created_at', cutoffIso).limit(5000),
    sbAny.from('doctor_agents').select('id, doctor_id, template_kind, enabled').limit(5000),
    getActiveAgentSubscriberDoctorIds(supabase),
  ]);

  const runs = (runsRes.data as RunRow[] | null) ?? [];
  const approvals = (approvalsRes.data as ApprovalRow[] | null) ?? [];
  const doctorAgents = (doctorAgentsRes.data as DoctorAgentRow[] | null) ?? [];

  // Map doctor_agent_id → template_kind pra agrupar runs por kind
  const agentKindMap = new Map<string, string>();
  for (const da of doctorAgents) agentKindMap.set(da.id, da.template_kind);

  // Aggregate runs by template_kind
  const runBuckets = new Map<string, {
    total: number; success: number; failed: number; skipped: number; approvals: number;
  }>();
  for (const r of runs) {
    const kind = agentKindMap.get(r.doctor_agent_id) ?? 'unknown';
    if (!runBuckets.has(kind)) {
      runBuckets.set(kind, { total: 0, success: 0, failed: 0, skipped: 0, approvals: 0 });
    }
    const b = runBuckets.get(kind)!;
    b.total++;
    if (r.status === 'success') b.success++;
    else if (r.status === 'failed') b.failed++;
    else if (r.status === 'skipped') b.skipped++;
    b.approvals += r.approvals_created ?? 0;
  }
  const runAggregations: RunAggregation[] = [];
  for (const [kind, b] of runBuckets) {
    runAggregations.push({
      template_kind: kind,
      total: b.total,
      success: b.success,
      failed: b.failed,
      skipped: b.skipped,
      success_rate: b.total > 0 ? Math.round((b.success / b.total) * 100) : 0,
      approvals_created: b.approvals,
    });
  }
  runAggregations.sort((a, b) => b.total - a.total);

  // Aggregate approvals by template_kind
  const apBuckets = new Map<string, {
    total: number; pending: number; approved: number; edited: number;
    rejected: number; sent: number; failed: number;
  }>();
  for (const a of approvals) {
    if (!apBuckets.has(a.template_kind)) {
      apBuckets.set(a.template_kind, {
        total: 0, pending: 0, approved: 0, edited: 0, rejected: 0, sent: 0, failed: 0,
      });
    }
    const b = apBuckets.get(a.template_kind)!;
    b.total++;
    if (a.status === 'pending') b.pending++;
    else if (a.status === 'approved') b.approved++;
    else if (a.status === 'edited') b.edited++;
    else if (a.status === 'rejected') b.rejected++;
    else if (a.status === 'sent') b.sent++;
    else if (a.status === 'failed') b.failed++;
  }
  const approvalAggregations: ApprovalAggregation[] = [];
  for (const [kind, b] of apBuckets) {
    const approvalRate = b.total > 0
      ? Math.round(((b.approved + b.edited + b.sent) / b.total) * 100)
      : 0;
    const sendDenom = b.sent + b.failed;
    const sendFailRate = sendDenom > 0 ? Math.round((b.failed / sendDenom) * 100) : 0;
    approvalAggregations.push({
      template_kind: kind,
      total: b.total,
      pending: b.pending,
      approved: b.approved,
      edited: b.edited,
      rejected: b.rejected,
      sent: b.sent,
      failed: b.failed,
      approval_rate: approvalRate,
      send_failure_rate: sendFailRate,
    });
  }
  approvalAggregations.sort((a, b) => b.total - a.total);

  // Recent failures (sent failures)
  const failures = approvals
    .filter((a) => a.status === 'failed' && a.send_error)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 20);
  let nameMap = new Map<string, string | null>();
  if (failures.length > 0) {
    const doctorIds = [...new Set(failures.map((f) => f.doctor_id))];
    const docRes = await sbAny.from('doctors').select('id, profile_id').in('id', doctorIds);
    const doctors = (docRes.data as { id: string; profile_id: string }[] | null) ?? [];
    const profileIds = doctors.map((d) => d.profile_id);
    if (profileIds.length > 0) {
      const profRes = await sbAny.from('profiles').select('id, name').in('id', profileIds);
      const profMap = new Map<string, string | null>(
        ((profRes.data as { id: string; name: string | null }[] | null) ?? []).map((p) => [p.id, p.name]),
      );
      nameMap = new Map(doctors.map((d) => [d.id, profMap.get(d.profile_id) ?? null]));
    }
  }
  const recentFailures: RecentFailure[] = failures.map((f) => ({
    id: `${f.doctor_id}-${f.created_at}`,
    doctor_id: f.doctor_id,
    doctor_name: nameMap.get(f.doctor_id) ?? null,
    template_kind: f.template_kind,
    send_error: f.send_error ?? '',
    created_at: f.created_at,
  }));

  // ---- Item 5: P50/P90 pending→action latency ----
  // "Action" = approve|edit|reject|sent|failed. Skipped pendings.
  const ACTION_STATUSES = new Set(['approved', 'edited', 'rejected', 'sent', 'failed']);
  const latencies: number[] = [];
  for (const a of approvals) {
    if (!ACTION_STATUSES.has(a.status)) continue;
    const dt = new Date(a.updated_at).getTime() - new Date(a.created_at).getTime();
    if (dt > 0 && dt < 30 * 86_400_000) latencies.push(dt / 60_000); // mins, cap 30d
  }
  function percentile(sorted: number[], p: number): number {
    if (sorted.length === 0) return 0;
    const idx = Math.min(sorted.length - 1, Math.floor(p * sorted.length));
    return Math.round(sorted[idx]);
  }
  latencies.sort((x, y) => x - y);
  const timing: TimingMetrics = {
    pendingToActionP50Min: latencies.length >= 3 ? percentile(latencies, 0.5) : null,
    pendingToActionP90Min: latencies.length >= 3 ? percentile(latencies, 0.9) : null,
    sampleSize: latencies.length,
  };

  // ---- Item 5: Cobrança conversion ----
  let cobTotal = 0;
  let cobSent = 0;
  let cobRejected = 0;
  for (const a of approvals) {
    if (a.template_kind !== 'cobranca_educada') continue;
    cobTotal++;
    if (a.status === 'sent') cobSent++;
    else if (a.status === 'rejected') cobRejected++;
  }
  const cobrancaConversion: CobrancaConversion = {
    totalDrafts: cobTotal,
    sentDrafts: cobSent,
    rejectedDrafts: cobRejected,
    conversionPct: cobTotal > 0 ? Math.round((cobSent / cobTotal) * 100) : 0,
  };

  // ---- Item 5: Top doctors by drafts approved ----
  const doctorBuckets = new Map<string, {
    total: number; approved: number; sent: number; lastActive: string;
  }>();
  for (const a of approvals) {
    if (!doctorBuckets.has(a.doctor_id)) {
      doctorBuckets.set(a.doctor_id, { total: 0, approved: 0, sent: 0, lastActive: a.created_at });
    }
    const b = doctorBuckets.get(a.doctor_id)!;
    b.total++;
    if (a.status === 'approved' || a.status === 'edited' || a.status === 'sent') b.approved++;
    if (a.status === 'sent') b.sent++;
    if (a.updated_at > b.lastActive) b.lastActive = a.updated_at;
  }
  const topDoctorEntries = [...doctorBuckets.entries()]
    .sort((a, b) => b[1].approved - a[1].approved)
    .slice(0, 10);

  // Resolve doctor → profile.name
  const topDoctorNameMap = new Map<string, string | null>();
  if (topDoctorEntries.length > 0) {
    const doctorIds = topDoctorEntries.map(([id]) => id);
    const docRes = await sbAny.from('doctors').select('id, profile_id').in('id', doctorIds);
    const docs = (docRes.data as { id: string; profile_id: string }[] | null) ?? [];
    const profileIds = docs.map((d) => d.profile_id);
    if (profileIds.length > 0) {
      const profRes = await sbAny.from('profiles').select('id, name').in('id', profileIds);
      const profMap = new Map<string, string | null>(
        ((profRes.data as { id: string; name: string | null }[] | null) ?? []).map((p) => [p.id, p.name]),
      );
      for (const d of docs) topDoctorNameMap.set(d.id, profMap.get(d.profile_id) ?? null);
    }
  }
  const topDoctors: TopDoctor[] = topDoctorEntries.map(([id, b]) => ({
    doctor_id: id,
    doctor_name: topDoctorNameMap.get(id) ?? null,
    drafts_total: b.total,
    drafts_approved: b.approved,
    drafts_sent: b.sent,
    approval_pct: b.total > 0 ? Math.round((b.approved / b.total) * 100) : 0,
    last_active: b.lastActive,
  }));

  // Overview
  const enabledAgents = doctorAgents.filter((da) => da.enabled).length;
  const uniqueDoctorsWithAgents = new Set(doctorAgents.map((da) => da.doctor_id).filter(Boolean));

  return {
    overview: {
      totalAgents: doctorAgents.length,
      enabledAgents,
      totalDoctors: uniqueDoctorsWithAgents.size,
      totalAgentSubscribers: agentSubscriberDoctorIds.size,
    },
    runs: runAggregations,
    approvals: approvalAggregations,
    recentFailures,
    timing,
    cobrancaConversion,
    topDoctors,
    windowDays: WINDOW_DAYS,
  };
}

export { WINDOW_DAYS };
