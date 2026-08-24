import { createClient } from "@/lib/supabase/server";
import { AlertsListClient } from "./_components/alerts-list-client";
import { CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = {
  subscription_refund: "Reembolso de assinatura",
  subscription_dispute: "Disputa de assinatura",
  webhook_signature_invalid: "Webhook com assinatura inválida",
  lgpd_delete_failed: "Falha em hard-delete LGPD",
  tier_inconsistency: "Inconsistência de tier",
  other: "Outro",
};

export default async function AdminAlertsPage() {
  const supabase = await createClient();

  const { data: alerts } = await supabase
    .from("admin_alerts")
    .select("id, kind, severity, message, payload, dismissed_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const all = alerts ?? [];
  const undismissed = all.filter((a) => !a.dismissed_at);
  const dismissed = all.filter((a) => !!a.dismissed_at);
  const counts = {
    critical: undismissed.filter((a) => a.severity === "critical").length,
    warning: undismissed.filter((a) => a.severity === "warning").length,
    info: undismissed.filter((a) => a.severity === "info").length,
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold text-text-primary">Alertas administrativos</h1>
        <p className="text-text-muted mt-1 text-sm">
          Eventos que exigem ação manual. {undismissed.length} pendente(s) ·{" "}
          <span className="text-brand-red">{counts.critical} crítico(s)</span> ·{" "}
          <span className="text-brand-orange">{counts.warning} aviso(s)</span> ·{" "}
          {counts.info} info
        </p>
      </header>

      {undismissed.length > 0 && (
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
            Pendentes
          </h2>
          <AlertsListClient alerts={undismissed} kindLabels={KIND_LABEL} />
        </section>
      )}

      {undismissed.length === 0 && (
        <div className="flex items-center justify-center gap-2 bg-app-bg2 border border-border-subtle rounded-cardLg p-8 text-center text-text-muted text-sm">
          <CheckCircle2 size={16} className="text-brand-primary" />
          Nenhum alerta pendente.
        </div>
      )}

      {dismissed.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">
            Histórico (últimos {dismissed.length})
          </h2>
          <AlertsListClient alerts={dismissed} kindLabels={KIND_LABEL} readOnly />
        </section>
      )}
    </div>
  );
}
