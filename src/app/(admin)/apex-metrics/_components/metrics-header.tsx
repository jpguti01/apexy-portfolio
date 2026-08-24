import { Sparkles, CheckCircle2, AlertTriangle, Users, Wrench, Activity, Download } from "lucide-react";

interface Props {
  windowDays: number;
  totalCalls: number;
  successRate: number;
  failureCount: number;
  uniqueUsers: number;
  uniqueTools: number;
}

export function MetricsHeader({ windowDays, totalCalls, successRate, failureCount, uniqueUsers, uniqueTools }: Props) {
  return (
    <header className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, var(--color-primary, #d4f56a), rgb(168 85 247))" }}
          >
            <Sparkles size={18} className="text-on-primary" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-syne font-extrabold text-text-primary leading-tight">
              Métricas Apex IA
            </h1>
            <p className="text-sm text-text-muted">
              Uso do agente nos últimos {windowDays} dias · audit trail via <code>apex_audit</code>
            </p>
          </div>
        </div>

        <a
          href={`/api/admin/apex-metrics/export?days=${windowDays}`}
          download
          className="inline-flex items-center gap-1.5 text-[12px] font-medium rounded-input px-3 py-2 border border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)] transition-colors"
        >
          <Download size={13} />
          Exportar CSV ({windowDays}d)
        </a>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard
          icon={Activity}
          label="Total de chamadas"
          value={totalCalls.toLocaleString("pt-BR")}
          color="rgb(168 85 247)"
        />
        <KpiCard
          icon={CheckCircle2}
          label="Taxa de sucesso"
          value={`${successRate.toFixed(1)}%`}
          color="rgb(212 245 106)"
        />
        <KpiCard
          icon={AlertTriangle}
          label="Falhas"
          value={failureCount.toLocaleString("pt-BR")}
          color="rgb(244 63 94)"
        />
        <KpiCard
          icon={Users}
          label="Usuários únicos"
          value={uniqueUsers.toLocaleString("pt-BR")}
          color="rgb(156 200 74)"
        />
        <KpiCard
          icon={Wrench}
          label="Tools distintas"
          value={uniqueTools.toLocaleString("pt-BR")}
          color="rgb(245 158 11)"
        />
      </div>
    </header>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      className="rounded-card border p-3"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <Icon size={11} style={{ color }} />
        <span className="text-[10px] uppercase tracking-widest text-text-muted/60 leading-none">
          {label}
        </span>
      </div>
      <p className="text-lg font-semibold tabular-nums" style={{ color }}>
        {value}
      </p>
    </div>
  );
}
