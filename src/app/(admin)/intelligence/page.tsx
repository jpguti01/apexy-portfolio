import type { ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  HeartPulse,
  LineChart,
  Radar,
  ShieldCheck,
  Users,
} from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { fetchIntelligenceDashboard } from "@/lib/intelligence/dashboard";
import { cn } from "@/lib/utils";
import { IntelligenceRefreshButton } from "./_components/intelligence-refresh-button";
import { SafetySignalActions } from "./_components/safety-signal-actions";

export const dynamic = "force-dynamic";

export default async function IntelligencePage() {
  await requirePortal("admin");
  const dashboard = await fetchIntelligenceDashboard(createAdminClient());
  const { kpis } = dashboard;

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 p-6 md:p-10">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
            <BrainCircuit size={14} />
            Apexy Intelligence
          </div>
          <h1 className="font-syne text-3xl font-bold text-text-primary">
            Safety, dados e crescimento em uma camada
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-text-muted">
            Visao operacional dos scores de paciente, sinais de seguranca, funil do marketplace,
            uso do Apex IA, ingestao Connect e coortes anonimas.
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 lg:items-end">
          <IntelligenceRefreshButton />
          <div className="rounded-md border border-border-subtle bg-[var(--material-card)] px-4 py-3 text-sm text-text-muted">
            Cron diario: <span className="font-semibold text-text-primary">05:30</span>
          </div>
        </div>
      </header>

      {dashboard.errors.length > 0 && (
        <section className="rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 shrink-0 text-amber-300" size={18} />
            <div>
              <p className="font-semibold text-amber-50">Intelligence Layer pendente no banco</p>
              <p className="mt-1 text-amber-100/80">
                A tela ja esta pronta, mas algumas queries retornaram erro. Aplique a migration
                nova antes de validar em producao.
              </p>
              <p className="mt-2 text-xs text-amber-100/70">{dashboard.errors[0]}</p>
            </div>
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<HeartPulse size={18} />}
          label="Longevity avg"
          value={kpis.avgLongevity}
          helper={`${kpis.latestScores} pacientes com score`}
        />
        <KpiCard
          icon={<Activity size={18} />}
          label="Recovery avg"
          value={kpis.avgRecovery}
          helper={`${kpis.avgDataCompleteness}% qualidade de dados`}
        />
        <KpiCard
          icon={<ShieldCheck size={18} />}
          label="Safety aberto"
          value={kpis.openSignals}
          helper={`${kpis.highSignals} high/critical`}
          tone={kpis.highSignals > 0 ? "alert" : "default"}
        />
        <KpiCard
          icon={<LineChart size={18} />}
          label="Marketplace booking"
          value={`${kpis.marketplaceBookingRate30d}%`}
          helper="ultimos 30 dias"
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Safety Layer" icon={<ShieldCheck size={18} />}>
          {dashboard.openSignals.length === 0 ? (
            <EmptyState title="Sem sinais abertos" body="Quando o refresh encontrar risco, ele aparece aqui." />
          ) : (
            <div className="divide-y divide-border-subtle">
              {dashboard.openSignals.slice(0, 8).map((signal) => (
                <div key={signal.id} className="grid gap-3 py-4 md:grid-cols-[120px_1fr_auto]">
                  <SeverityBadge severity={signal.severity} />
                  <div>
                    <p className="font-semibold text-text-primary">{signal.title}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {signal.patient_id
                        ? dashboard.people.patientNames[signal.patient_id] ?? shortId(signal.patient_id)
                        : "Paciente nao informado"}
                      {signal.doctor_id
                        ? ` / ${dashboard.people.doctorNames[signal.doctor_id] ?? shortId(signal.doctor_id)}`
                        : ""}
                    </p>
                    <p className="mt-1 text-sm leading-5 text-text-muted">{signal.summary}</p>
                    {signal.recommended_action && (
                      <p className="mt-2 text-xs text-text-muted">
                        Acao: {signal.recommended_action}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 md:items-end">
                    <span className="text-xs text-text-muted">{formatDate(signal.source_date)}</span>
                    <SafetySignalActions signalId={signal.id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Scores recentes" icon={<Radar size={18} />}>
          {dashboard.latestScores.length === 0 ? (
            <EmptyState title="Sem scores" body="O cron vai popular esta lista apos a migration." />
          ) : (
            <div className="space-y-3">
              {dashboard.latestScores.slice(0, 8).map((score) => (
                <div
                  key={`${score.patient_id}-${score.score_date}`}
                  className="rounded-md border border-border-subtle bg-[var(--material-active)] p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text-primary">
                        {dashboard.people.patientNames[score.patient_id] ?? shortId(score.patient_id)}
                      </p>
                      <p className="text-xs text-text-muted">{score.recommendation_key}</p>
                    </div>
                    <span className="text-xl font-bold text-text-primary">
                      {score.longevity_score}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-text-muted">
                    <MiniMetric label="Cons." value={score.consistency_score} />
                    <MiniMetric label="Rec." value={score.recovery_score} />
                    <MiniMetric label="Dados" value={score.data_completeness_score} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel title="Marketplace Trust Loop" icon={<BarChart3 size={18} />}>
          {dashboard.marketplace.length === 0 ? (
            <EmptyState title="Sem funil" body="Views e agendamentos entram aqui por profissional." />
          ) : (
            <div className="space-y-3">
              {dashboard.marketplace.slice(0, 6).map((row) => (
                <div key={row.doctor_id} className="rounded-md border border-border-subtle p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">
                        {dashboard.people.doctorNames[row.doctor_id] ?? shortId(row.doctor_id)}
                      </p>
                      <p className="text-xs text-text-muted">{row.trust_tier ?? "unranked"}</p>
                    </div>
                    <span className="text-sm font-bold text-primary">
                      {formatPct(row.booking_rate_pct)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-text-muted">
                    {row.profile_views + row.post_views} views / {row.appointments_started} leads
                  </p>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Apex IA" icon={<BrainCircuit size={18} />}>
          <div className="mb-4 rounded-md border border-border-subtle bg-[var(--material-active)] p-3">
            <p className="text-xs uppercase tracking-[0.12em] text-text-muted">Success rate</p>
            <p className="mt-1 text-3xl font-bold text-text-primary">{kpis.apexSuccessRate30d}%</p>
          </div>
          <div className="space-y-2">
            {dashboard.apexUsage.slice(0, 7).map((row) => (
              <div key={`${row.usage_date}-${row.scope}-${row.role}`} className="flex items-center justify-between text-sm">
                <span className="text-text-muted">{row.scope}</span>
                <span className="font-semibold text-text-primary">{row.calls} calls</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Research Cohorts" icon={<Users size={18} />}>
          {dashboard.cohorts.length === 0 ? (
            <EmptyState title="Sem coortes publicaveis" body="A view exige amostra minima de 5 pacientes." />
          ) : (
            <div className="space-y-3">
              {dashboard.cohorts.slice(0, 6).map((row) => (
                <div
                  key={`${row.fact_date}-${row.subscription_tier}-${row.nutrition_goal}-${row.activity_level}`}
                  className="rounded-md border border-border-subtle p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-text-primary">
                      {row.subscription_tier} / {row.nutrition_goal}
                    </p>
                    <span className="text-xs text-text-muted">n={row.sample_size}</span>
                  </div>
                  <p className="mt-2 text-xs text-text-muted">
                    Adesao {formatPct(row.adherence_rate_pct)} / conectado{" "}
                    {formatPct(row.connected_data_rate_pct)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          icon={<Users size={18} />}
          label="Patient-days 14d"
          value={kpis.activePatientDays14d}
          helper="base comportamental"
        />
        <KpiCard
          icon={<Activity size={18} />}
          label="Connect records 14d"
          value={kpis.connectedHealthRecords14d}
          helper="wearables e mobile sync"
        />
        <KpiCard
          icon={<BarChart3 size={18} />}
          label="Coortes 30d"
          value={kpis.cohortRows30d}
          helper="amostra anonima minima"
        />
      </section>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  helper,
  tone = "default",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  helper: string;
  tone?: "default" | "alert";
}) {
  return (
    <div
      className={cn(
        "rounded-md border bg-[var(--material-card)] p-4",
        tone === "alert" ? "border-red-500/30" : "border-border-subtle",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={tone === "alert" ? "text-red-300" : "text-primary"}>{icon}</span>
        <span className="text-xs uppercase tracking-[0.12em] text-text-muted">{label}</span>
      </div>
      <p className="mt-4 text-3xl font-bold text-text-primary">{value}</p>
      <p className="mt-1 text-sm text-text-muted">{helper}</p>
    </div>
  );
}

function Panel({
  title,
  icon,
  children,
  className,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-md border border-border-subtle bg-[var(--material-card)] p-4", className)}>
      <div className="mb-4 flex items-center gap-2">
        <span className="text-primary">{icon}</span>
        <h2 className="font-syne text-lg font-bold text-text-primary">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-md border border-dashed border-border-subtle p-6 text-center">
      <p className="font-semibold text-text-primary">{title}</p>
      <p className="mt-1 text-sm text-text-muted">{body}</p>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const klass =
    severity === "critical" || severity === "high"
      ? "border-red-500/30 bg-red-500/10 text-red-300"
      : severity === "medium"
        ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
        : "border-border-subtle bg-[var(--material-active)] text-text-muted";

  return (
    <span className={cn("inline-flex h-7 items-center justify-center rounded-md border px-2 text-xs font-semibold", klass)}>
      {severity}
    </span>
  );
}

function MiniMetric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-text-muted">{label}</p>
      <p className="font-semibold text-text-primary">{value}</p>
    </div>
  );
}

function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}...` : id;
}

function formatDate(value: string): string {
  return value.slice(5).replace("-", "/");
}

function formatPct(value: number | string | null): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0%";
  return `${Math.round(n * 10) / 10}%`;
}
