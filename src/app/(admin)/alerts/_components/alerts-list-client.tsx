"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Alert = {
  id: number;
  kind: string;
  severity: string;
  message: string;
  payload: unknown;
  dismissed_at: string | null;
  created_at: string;
};

const SEVERITY_COLORS: Record<string, { border: string; icon: string; bg: string }> = {
  critical: { border: "border-brand-red/40", icon: "text-brand-red", bg: "bg-brand-red/5" },
  warning: { border: "border-brand-orange/40", icon: "text-brand-orange", bg: "bg-brand-orange/5" },
  info: { border: "border-brand-primary/40", icon: "text-brand-primary", bg: "bg-brand-primary/5" },
};

const SEVERITY_ICONS = {
  critical: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function AlertsListClient({
  alerts: initial,
  kindLabels,
  readOnly = false,
}: {
  alerts: Alert[];
  kindLabels: Record<string, string>;
  readOnly?: boolean;
}) {
  const [alerts, setAlerts] = useState(initial);
  const [dismissing, setDismissing] = useState<number | null>(null);

  async function handleDismiss(id: number) {
    setDismissing(id);
    const supabase = createClient();
    const { error } = await supabase
      .from("admin_alerts")
      .update({ dismissed_at: new Date().toISOString() })
      .eq("id", id);
    setDismissing(null);
    if (!error) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }
  }

  if (alerts.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <AnimatePresence>
        {alerts.map((a) => {
          const colors = SEVERITY_COLORS[a.severity] ?? SEVERITY_COLORS.info;
          const Icon = SEVERITY_ICONS[a.severity as keyof typeof SEVERITY_ICONS] ?? Info;
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`rounded-card border p-4 ${colors.border} ${colors.bg}`}
            >
              <div className="flex items-start gap-3">
                <Icon size={18} className={`flex-shrink-0 mt-0.5 ${colors.icon}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${colors.icon}`}>
                      {kindLabels[a.kind] ?? a.kind}
                    </span>
                    <span className="text-[10px] text-text-muted">
                      {new Date(a.created_at).toLocaleString("pt-BR")}
                    </span>
                    {a.dismissed_at && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-text-muted">
                        <CheckCircle2 size={11} /> resolvido em{" "}
                        {new Date(a.dismissed_at).toLocaleDateString("pt-BR")}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-text-primary">{a.message}</p>
                  {a.payload ? (
                    <details className="mt-2 text-[11px] text-text-muted">
                      <summary className="cursor-pointer hover:text-text-primary">
                        payload
                      </summary>
                      <pre className="mt-1 p-2 rounded-card bg-app-bg2 border border-border-subtle overflow-auto text-[10px]">
                        {String(JSON.stringify(a.payload, null, 2))}
                      </pre>
                    </details>
                  ) : null}
                </div>
                {!readOnly && (
                  <button
                    onClick={() => handleDismiss(a.id)}
                    disabled={dismissing === a.id}
                    className="text-text-muted hover:text-brand-primary transition-colors flex-shrink-0 disabled:opacity-40"
                    aria-label="Marcar resolvido"
                  >
                    {dismissing === a.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
