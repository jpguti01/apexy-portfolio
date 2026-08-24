import { Activity } from "lucide-react";
import { PulseKpiCard } from "./pulse-kpi";
import type { PulseKpi } from "../data/types";

export function PulseSection({ pulse }: { pulse: PulseKpi[] }) {
  return (
    <section>
      <h2 className="mb-3 inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--color-muted)]">
        <Activity size={14} className="text-brand-primary" />
        Pulse
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {pulse.map((p) => (
          <PulseKpiCard key={p.id} kpi={p} />
        ))}
      </div>
    </section>
  );
}
