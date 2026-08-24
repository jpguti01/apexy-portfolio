"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { runAlertAction } from "../actions";
import type { AlertItem } from "../data/types";

export function AlertCard({ alert }: { alert: AlertItem }) {
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <div className="flex items-center gap-2 p-4 rounded-xl border border-brand-primary-soft-30 bg-brand-primary-soft-10 text-sm text-brand-primary">
        <CheckCircle2 size={16} />
        Ação executada — {alert.title}
      </div>
    );
  }

  const severityCls =
    alert.severity === "critical"
      ? "border-red-500/30 bg-red-500/5"
      : "border-yellow-500/30 bg-yellow-500/5";

  return (
    <div className={`p-4 rounded-xl border ${severityCls} flex flex-col md:flex-row md:items-center md:justify-between gap-3`}>
      <div className="min-w-0">
        <div className="font-medium text-[var(--color-text)] truncate">{alert.title}</div>
        <div className="text-xs text-[var(--color-muted)] mt-0.5 truncate">{alert.context}</div>
        {error && <div className="text-xs text-red-300 mt-1">{error}</div>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {alert.secondaryCta && (
          <Link
            href={alert.secondaryCta.href}
            className="px-3 py-1.5 rounded-md border border-[var(--color-border)] text-xs hover:bg-[var(--color-bg2)]"
          >
            {alert.secondaryCta.label}
          </Link>
        )}
        {alert.primaryCta && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const r = await runAlertAction(alert.primaryCta!.action, alert.primaryCta!.payload ?? {});
                if (r.error) {
                  setError(r.error);
                } else {
                  setDone(true);
                }
              })
            }
            className="px-3 py-1.5 rounded-md bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs font-medium disabled:opacity-50"
          >
            {pending ? "Executando..." : alert.primaryCta.label}
          </button>
        )}
      </div>
    </div>
  );
}
