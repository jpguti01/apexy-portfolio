import type { AgentRunContext, AgentRunner } from './types';
import { createAgentReportApproval } from './reporting';

type ApprovalRow = {
  id: string;
  template_kind: string;
  kind: string;
  patient_id: string | null;
  context_summary: string | null;
  draft_text: string | null;
  created_at: string;
  expires_at: string;
};

type ApprovalGroup = {
  templateKind: string;
  label: string;
  count: number;
  oldCount: number;
  expiringCount: number;
  longDraftCount: number;
  recommendation: string;
};

const TEMPLATE_LABEL: Record<string, string> = {
  resumo_manha: 'Resumo da Manha',
  lembrete_retorno: 'Lembrete de Retorno',
  cobranca_educada: 'Cobranca Educada',
  reengajamento: 'Reengajamento',
  rascunho_plano: 'Rascunho de Plano',
  analise_adesao: 'Analise de Adesao',
  radar_oportunidade: 'Radar de Oportunidade',
  campanhas_inteligentes: 'Campanhas Inteligentes',
};

const HIGH_RISK_KINDS = new Set(['cobranca_educada', 'rascunho_plano']);

export const copilotoAprovacoesRunner: AgentRunner = async (sb, doctorId, context?: AgentRunContext) => {
  const { data } = await (sb as unknown as ApprovalQueryClient)
    .from('agent_approvals')
    .select('id, template_kind, kind, patient_id, context_summary, draft_text, created_at, expires_at')
    .eq('doctor_id', doctorId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  const pending = (data ?? []).filter((approval) => approval.template_kind !== 'copiloto_aprovacoes');
  const now = new Date();
  const oldApprovals = pending.filter((approval) => ageHours(approval.created_at, now) >= 24);
  const expiringApprovals = pending.filter((approval) => hoursUntil(approval.expires_at, now) <= 24);
  const financialRisk = pending.filter((approval) => approval.template_kind === 'cobranca_educada');
  const clinicalRisk = pending.filter((approval) => approval.template_kind === 'rascunho_plano');
  const longDrafts = pending.filter((approval) => (approval.draft_text?.length ?? 0) >= 900);
  const grouped = groupApprovals(pending, now);
  const markdown = renderCopilotMarkdown({
    pending,
    grouped,
    oldCount: oldApprovals.length,
    expiringCount: expiringApprovals.length,
    financialRiskCount: financialRisk.length,
    clinicalRiskCount: clinicalRisk.length,
    longDraftCount: longDrafts.length,
  });

  const approvalStatus = context?.agentRunId && pending.length > 0
    ? await createAgentReportApproval(sb, {
        agentRunId: context.agentRunId,
        doctorId,
        templateKind: 'copiloto_aprovacoes',
        markdown,
        contextSummary: `${pending.length} aprovacao(oes) pendente(s) agrupada(s) por risco e prioridade.`,
        payload: {
          pendingApprovals: pending.length,
          groups: grouped,
          oldApprovals: oldApprovals.map((approval) => approval.id),
          expiringApprovals: expiringApprovals.map((approval) => approval.id),
          financialRisk: financialRisk.map((approval) => approval.id),
          clinicalRisk: clinicalRisk.map((approval) => approval.id),
          longDrafts: longDrafts.map((approval) => approval.id),
        },
      })
    : null;

  if (approvalStatus && typeof approvalStatus === 'object' && 'error' in approvalStatus) {
    throw new Error(`approvals_copilot_failed:${approvalStatus.error}`);
  }

  return {
    markdown,
    stats: {
      pendingApprovals: pending.length,
      groups: grouped.length,
      olderThan24h: oldApprovals.length,
      expiringSoon: expiringApprovals.length,
      financialRisk: financialRisk.length,
      clinicalRisk: clinicalRisk.length,
      longDrafts: longDrafts.length,
      draftsCreated: approvalStatus === 'created' ? 1 : 0,
      skippedDuplicates: approvalStatus === 'duplicate' ? 1 : 0,
    },
    items: grouped.map((group) => ({ ...group })),
  };
};

function groupApprovals(rows: ApprovalRow[], now: Date): ApprovalGroup[] {
  const byKind = new Map<string, ApprovalRow[]>();
  for (const row of rows) {
    byKind.set(row.template_kind, [...(byKind.get(row.template_kind) ?? []), row]);
  }

  return [...byKind.entries()]
    .map(([templateKind, approvals]) => {
      const oldCount = approvals.filter((approval) => ageHours(approval.created_at, now) >= 24).length;
      const expiringCount = approvals.filter((approval) => hoursUntil(approval.expires_at, now) <= 24).length;
      const longDraftCount = approvals.filter((approval) => (approval.draft_text?.length ?? 0) >= 900).length;
      return {
        templateKind,
        label: TEMPLATE_LABEL[templateKind] ?? templateKind,
        count: approvals.length,
        oldCount,
        expiringCount,
        longDraftCount,
        recommendation: recommendationFor(templateKind, {
          count: approvals.length,
          oldCount,
          expiringCount,
          longDraftCount,
        }),
      };
    })
    .sort((a, b) => riskScore(b) - riskScore(a));
}

function renderCopilotMarkdown(args: {
  pending: ApprovalRow[];
  grouped: ApprovalGroup[];
  oldCount: number;
  expiringCount: number;
  financialRiskCount: number;
  clinicalRiskCount: number;
  longDraftCount: number;
}): string {
  const lines = ['## Copiloto de Aprovacoes', ''];

  if (args.pending.length === 0) {
    lines.push('Fila limpa. Nenhum rascunho pendente para revisar neste ciclo.');
    lines.push('');
    lines.push('O copiloto segue monitorando idade da fila, expiracao, risco financeiro e risco clinico.');
    return lines.join('\n');
  }

  lines.push(`Fila atual: **${args.pending.length}** item(ns) pendente(s).`);
  lines.push('');
  lines.push('### Prioridades');
  lines.push(`- ${args.oldCount} item(ns) com mais de 24h sem revisao.`);
  lines.push(`- ${args.expiringCount} item(ns) expiram em ate 24h.`);
  lines.push(`- ${args.financialRiskCount} cobranca(s) precisam de cuidado de tom.`);
  lines.push(`- ${args.clinicalRiskCount} plano(s) precisam de revisao clinica antes de envio.`);
  lines.push(`- ${args.longDraftCount} rascunho(s) longo(s) merecem leitura completa.`);
  lines.push('');
  lines.push('### Agrupamento sugerido');
  for (const group of args.grouped.slice(0, 6)) {
    lines.push(`- **${group.label}**: ${group.count} pendente(s). ${group.recommendation}`);
  }
  lines.push('');
  lines.push('Nada e enviado automaticamente: aprove, edite ou recuse na fila.');
  return lines.join('\n');
}

function recommendationFor(
  templateKind: string,
  signals: { count: number; oldCount: number; expiringCount: number; longDraftCount: number },
): string {
  if (signals.expiringCount > 0) return 'Revisar primeiro porque ha itens perto de expirar.';
  if (HIGH_RISK_KINDS.has(templateKind)) return 'Abrir individualmente antes de aprovar em lote.';
  if (signals.longDraftCount > 0) return 'Conferir texto completo e reduzir se estiver repetitivo.';
  if (signals.oldCount > 0) return 'Dar prioridade para nao esfriar a oportunidade.';
  if (signals.count >= 3) return 'Pode revisar em bloco, mantendo aprovacao humana.';
  return 'Fila pequena, boa para fechar agora.';
}

function riskScore(group: ApprovalGroup): number {
  return group.expiringCount * 50
    + group.oldCount * 20
    + group.longDraftCount * 10
    + (HIGH_RISK_KINDS.has(group.templateKind) ? 12 : 0)
    + group.count;
}

function ageHours(iso: string, now: Date): number {
  return (now.getTime() - new Date(iso).getTime()) / 3_600_000;
}

function hoursUntil(iso: string, now: Date): number {
  return (new Date(iso).getTime() - now.getTime()) / 3_600_000;
}

type ApprovalQueryClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: unknown) => {
        eq: (column: string, value: unknown) => {
          order: (column: string, options: { ascending: boolean }) => Promise<{ data: ApprovalRow[] | null }>;
        };
      };
    };
  };
};
