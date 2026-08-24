import Link from "next/link";
import type { PulseKpi } from "../data/types";

const STATUS_DOT: Record<PulseKpi["status"], string> = {
  healthy: "bg-emerald-400",
  warning: "bg-yellow-400",
  alert: "bg-red-400",
  neutral: "bg-[var(--color-muted)]",
};

export function PulseKpiCard({ kpi }: { kpi: PulseKpi }) {
  const inner = (
    <div className="p-5 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary)] transition-colors h-full">
      <div className="flex items-center gap-2 mb-2">
        <span className={`w-2 h-2 rounded-full ${STATUS_DOT[kpi.status]}`} />
        <span className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
          {kpi.label}
        </span>
      </div>
      <div className="text-2xl md:text-3xl font-semibold">{kpi.value}</div>
      {kpi.delta && <div className="text-xs text-[var(--color-muted)] mt-1">{kpi.delta}</div>}
    </div>
  );
  return kpi.href ? <Link href={kpi.href}>{inner}</Link> : inner;
}
