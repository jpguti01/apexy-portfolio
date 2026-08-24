// Marketplace Sprint 7 — Admin Dashboard
//
// Read-only métricas de Marketplace Agents: runs, approvals, send rate,
// planos de agentes. Lê agent_runs + agent_approvals +
// doctor_agents + doctors/doctor_subscriptions. Agregações em memória, zero LLM.

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAgentsAnalytics } from '@/lib/agents/analytics';
import {
  AlarmClock,
  Banknote,
  Bot,
  CheckCircle2,
  ClipboardList,
  Crown,
  DollarSign,
  HeartHandshake,
  LineChart,
  Send,
  AlertTriangle,
  Sun,
  TrendingUp,
  Clock,
  Sparkles,
  Timer,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge';

export const dynamic = 'force-dynamic';

const TEMPLATE_LABELS: Record<string, { label: string }> = {
  resumo_manha: { label: 'Resumo da Manhã' },
  lembrete_retorno: { label: 'Lembrete de Retorno' },
  cobranca_educada: { label: 'Cobrança Educada' },
  reengajamento: { label: 'Reengajamento' },
  rascunho_plano: { label: 'Rascunho de Plano' },
  analise_adesao: { label: 'Análise de Adesão' },
};

const TEMPLATE_ICON_META: Record<string, { icon: LucideIcon; tone: ApexyIconTone }> = {
  resumo_manha: { icon: Sun, tone: 'gold' },
  lembrete_retorno: { icon: AlarmClock, tone: 'lime' },
  cobranca_educada: { icon: Banknote, tone: 'orange' },
  reengajamento: { icon: HeartHandshake, tone: 'lime' },
  rascunho_plano: { icon: ClipboardList, tone: 'purple' },
  analise_adesao: { icon: LineChart, tone: 'gold' },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'agora';
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

export default async function AdminAgentsPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role?: string } | null)?.role !== 'admin') redirect('/dashboard');

  const analytics = await getAgentsAnalytics(sb);
  const totalApprovalsCreated = analytics.runs.reduce((a, b) => a + b.approvals_created, 0);
  const totalApprovals = analytics.approvals.reduce((a, b) => a + b.total, 0);
  const approvalRateAvg = totalApprovals > 0
    ? Math.round(analytics.approvals.reduce(
        (a, b) => a + (b.approved + b.edited + b.sent),
        0,
      ) / totalApprovals * 100)
    : 0;
  const totalSent = analytics.approvals.reduce((a, b) => a + b.sent, 0);
  const totalSendFailed = analytics.approvals.reduce((a, b) => a + b.failed, 0);
  const sendSuccessRate = (totalSent + totalSendFailed) > 0
    ? Math.round((totalSent / (totalSent + totalSendFailed)) * 100)
    : 0;
  const topAgent = analytics.runs[0]?.template_kind ?? '—';
  const topLabel = TEMPLATE_LABELS[topAgent] ?? { label: topAgent };
  const topMeta = TEMPLATE_ICON_META[topAgent] ?? { icon: Bot, tone: 'slate' as const };

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="font-syne text-3xl font-bold flex items-center gap-2">
          <Bot className="size-6 text-brand-primary" /> Marketplace Agentes — Dashboard
        </h1>
        <p className="text-sm text-text-muted">
          Janela últimos {analytics.windowDays} dias. Read-only. Agregações em memória, zero LLM.
        </p>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard
          icon={<Bot className="size-4 text-brand-primary" />}
          label="Agentes ativos"
          value={`${analytics.overview.enabledAgents}/${analytics.overview.totalAgents}`}
        />
        <KpiCard
          icon={<Users className="size-4 text-blue-400" />}
          label="Planos agentes"
          value={String(analytics.overview.totalAgentSubscribers)}
          subtitle="Pro/Master + legado"
        />
        <KpiCard
          icon={<Sparkles className="size-4 text-amber-400" />}
          label="Drafts criados"
          value={String(totalApprovalsCreated)}
          subtitle={`${analytics.windowDays}d`}
          accent={totalApprovalsCreated > 0}
        />
        <KpiCard
          icon={<CheckCircle2 className="size-4 text-green-400" />}
          label="Approval rate"
          value={`${approvalRateAvg}%`}
          subtitle={`${totalApprovals} aprovações`}
        />
        <KpiCard
          icon={<Send className="size-4 text-brand-primary" />}
          label="Send success"
          value={`${sendSuccessRate}%`}
          subtitle={`${totalSent} enviados`}
        />
      </div>

      {/* Top agent banner */}
      {topAgent !== '—' && (
        <div className="rounded-2xl bg-brand-primary/[0.05] border border-brand-primary/30 p-4 flex items-center gap-3">
          <TrendingUp className="size-5 text-brand-primary shrink-0" />
          <div>
            <p className="text-xs uppercase tracking-wider text-text-muted font-semibold">Top agent</p>
            <p className="text-sm font-semibold inline-flex items-center gap-1.5 flex-wrap">
              <ApexyIconBadge icon={topMeta.icon} tone={topMeta.tone} size="xs" active />
              {topLabel.label} —{' '}
              <span className="text-brand-primary">{analytics.runs[0].total} runs · {analytics.runs[0].approvals_created} drafts</span>
            </p>
          </div>
        </div>
      )}

      {/* Breakdown by template */}
      <section className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <h2 className="font-syne text-lg font-bold">Por agente — últimos {analytics.windowDays}d</h2>
        {analytics.runs.length === 0 ? (
          <p className="text-xs text-text-muted py-4">Nenhuma execução nos últimos {analytics.windowDays} dias.</p>
        ) : (
          <table className="w-full text-xs">
            <thead className="text-text-muted uppercase tracking-wider">
              <tr>
                <th className="text-left py-2">Template</th>
                <th className="text-right py-2 px-2">Runs</th>
                <th className="text-right py-2 px-2">Success rate</th>
                <th className="text-right py-2 px-2">Drafts</th>
                <th className="text-right py-2 px-2">Approval rate</th>
                <th className="text-right py-2 px-2">Send fail</th>
              </tr>
            </thead>
            <tbody>
              {analytics.runs.map((r) => {
                const ap = analytics.approvals.find((a) => a.template_kind === r.template_kind);
                const label = TEMPLATE_LABELS[r.template_kind] ?? { label: r.template_kind };
                const meta = TEMPLATE_ICON_META[r.template_kind] ?? { icon: Bot, tone: 'slate' as const };
                return (
                  <tr key={r.template_kind} className="border-t border-[var(--color-border,rgba(255,255,255,0.05))]">
                    <td className="py-2">
                      <span className="font-medium inline-flex items-center gap-1.5">
                        <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="xs" active />
                        {label.label}
                      </span>
                    </td>
                    <td className="text-right py-2 px-2 tabular-nums font-mono">{r.total}</td>
                    <td className={`text-right py-2 px-2 tabular-nums font-mono ${
                      r.success_rate >= 90 ? 'text-green-400' :
                      r.success_rate >= 70 ? 'text-amber-400' :
                      'text-red-400'
                    }`}>
                      {r.success_rate}%
                    </td>
                    <td className="text-right py-2 px-2 tabular-nums font-mono">{r.approvals_created}</td>
                    <td className={`text-right py-2 px-2 tabular-nums font-mono ${
                      (ap?.approval_rate ?? 0) >= 70 ? 'text-green-400' :
                      (ap?.approval_rate ?? 0) >= 40 ? 'text-amber-400' :
                      'text-text-muted'
                    }`}>
                      {ap ? `${ap.approval_rate}%` : '—'}
                    </td>
                    <td className={`text-right py-2 px-2 tabular-nums font-mono ${
                      (ap?.send_failure_rate ?? 0) > 10 ? 'text-red-400' :
                      (ap?.send_failure_rate ?? 0) > 0 ? 'text-amber-400' :
                      'text-text-muted'
                    }`}>
                      {ap && (ap.sent + ap.failed) > 0 ? `${ap.send_failure_rate}%` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* Item 5: P50/P90 + Cobrança conversion */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <KpiCard
          icon={<Timer className="size-4 text-blue-400" />}
          label="P50 pending→ação"
          value={analytics.timing.pendingToActionP50Min !== null
            ? formatLatency(analytics.timing.pendingToActionP50Min)
            : '—'}
          subtitle={`n=${analytics.timing.sampleSize}`}
        />
        <KpiCard
          icon={<Timer className="size-4 text-amber-400" />}
          label="P90 pending→ação"
          value={analytics.timing.pendingToActionP90Min !== null
            ? formatLatency(analytics.timing.pendingToActionP90Min)
            : '—'}
          subtitle="cap 30d, sample ≥3"
        />
        <KpiCard
          icon={<DollarSign className="size-4 text-green-400" />}
          label="Cobrança conversion"
          value={analytics.cobrancaConversion.totalDrafts > 0
            ? `${analytics.cobrancaConversion.conversionPct}%`
            : '—'}
          subtitle={`${analytics.cobrancaConversion.sentDrafts}/${analytics.cobrancaConversion.totalDrafts} enviados`}
          accent={analytics.cobrancaConversion.conversionPct >= 50}
        />
      </div>

      {/* Item 5: Top doctors por drafts aprovados */}
      <section className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <h2 className="font-syne text-lg font-bold flex items-center gap-2">
          <Crown className="size-5 text-amber-400" /> Top doctors — drafts aprovados ({analytics.windowDays}d)
        </h2>
        {analytics.topDoctors.length === 0 ? (
          <p className="text-xs text-text-muted py-4">Nenhuma aprovação nos últimos {analytics.windowDays} dias.</p>
        ) : (
          <table className="w-full text-xs">
            <thead className="text-text-muted uppercase tracking-wider">
              <tr>
                <th className="text-left py-2">#</th>
                <th className="text-left py-2">Doctor</th>
                <th className="text-right py-2 px-2">Aprovados</th>
                <th className="text-right py-2 px-2">Enviados</th>
                <th className="text-right py-2 px-2">Approval %</th>
                <th className="text-right py-2 px-2">Última ação</th>
              </tr>
            </thead>
            <tbody>
              {analytics.topDoctors.map((d, i) => (
                <tr key={d.doctor_id} className="border-t border-[var(--color-border,rgba(255,255,255,0.05))]">
                  <td className="py-2 text-text-muted tabular-nums">{i + 1}</td>
                  <td className="py-2 font-medium">{d.doctor_name ?? d.doctor_id.slice(0, 8)}</td>
                  <td className="text-right py-2 px-2 tabular-nums font-mono">{d.drafts_approved}/{d.drafts_total}</td>
                  <td className="text-right py-2 px-2 tabular-nums font-mono">{d.drafts_sent}</td>
                  <td className={`text-right py-2 px-2 tabular-nums font-mono ${
                    d.approval_pct >= 70 ? 'text-green-400' :
                    d.approval_pct >= 40 ? 'text-amber-400' :
                    'text-text-muted'
                  }`}>
                    {d.approval_pct}%
                  </td>
                  <td className="text-right py-2 px-2 text-[10px] text-text-muted">{timeAgo(d.last_active)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Recent failures */}
      <section className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <h2 className="font-syne text-lg font-bold flex items-center gap-2">
          <AlertTriangle className="size-5 text-red-400" /> Send failures recentes
        </h2>
        {analytics.recentFailures.length === 0 ? (
          <p className="text-xs text-text-muted py-4">Nenhuma falha de envio nos últimos {analytics.windowDays} dias.</p>
        ) : (
          <ul className="space-y-2">
            {analytics.recentFailures.map((f) => {
              const label = TEMPLATE_LABELS[f.template_kind] ?? { label: f.template_kind };
              const meta = TEMPLATE_ICON_META[f.template_kind] ?? { icon: Bot, tone: 'slate' as const };
              return (
                <li
                  key={f.id}
                  className="rounded-xl bg-red-400/[0.04] border border-red-400/20 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-3 text-xs flex-wrap">
                    <span className="font-medium inline-flex items-center gap-1.5">
                      <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="xs" active />
                      {label.label}
                      {f.doctor_name && <span className="text-text-muted"> · {f.doctor_name}</span>}
                    </span>
                    <span className="text-[10px] text-text-muted flex items-center gap-1">
                      <Clock className="size-3" /> {timeAgo(f.created_at)}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-red-400/90 break-all line-clamp-2">{f.send_error}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}

function formatLatency(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = mins / 60;
  if (h < 24) return `${h.toFixed(h < 10 ? 1 : 0)}h`;
  return `${(h / 24).toFixed(1)}d`;
}

function KpiCard({
  icon, label, value, subtitle, accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtitle?: string;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-2xl border p-4 ${
      accent
        ? 'bg-brand-primary/5 border-brand-primary/30'
        : 'bg-[var(--material-card,rgba(255,255,255,0.03))] border-[var(--color-border,rgba(255,255,255,0.1))]'
    }`}>
      <div className="flex items-center gap-2 text-xs text-text-muted uppercase tracking-wider">
        {icon} {label}
      </div>
      <div className="mt-1 font-syne text-2xl font-bold tabular-nums">{value}</div>
      {subtitle && <p className="text-[10px] text-text-muted mt-0.5">{subtitle}</p>}
    </div>
  );
}
