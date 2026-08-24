import { AlertTriangle } from "lucide-react";
import { AlertCard } from "./alert-card";
import type { AlertItem } from "../data/types";

export function AlertsSection({ alerts }: { alerts: AlertItem[] }) {
  return (
    <section>
      <h2 className="mb-3 inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--color-muted)]">
        <AlertTriangle size={14} className="text-brand-primary" />
        Precisa de você agora
      </h2>
      {alerts.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-[var(--color-border)] text-center text-sm text-[var(--color-muted)]">
          Tudo limpo. Nenhum alerta agora — bom momento pra mandar follow-up proativo.
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map((a) => (
            <AlertCard key={a.id} alert={a} />
          ))}
        </div>
      )}
    </section>
  );
}
