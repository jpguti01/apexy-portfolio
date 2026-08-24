"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Eye, X } from "lucide-react";
import { cn } from "@/lib/utils";

type SignalAction = "acknowledge" | "resolve" | "dismiss";

const ACTIONS: Array<{
  action: SignalAction;
  label: string;
  icon: typeof Eye;
  tone: "neutral" | "success" | "muted";
}> = [
  { action: "acknowledge", label: "Reconhecer", icon: Eye, tone: "neutral" },
  { action: "resolve", label: "Resolver", icon: Check, tone: "success" },
  { action: "dismiss", label: "Descartar", icon: X, tone: "muted" },
];

export function SafetySignalActions({ signalId }: { signalId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<SignalAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = pendingAction !== null || isPending;

  async function submit(action: SignalAction) {
    if (busy) return;
    setError(null);
    setPendingAction(action);
    try {
      const response = await fetch(`/api/intelligence/signals/${signalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!response.ok) {
        setError("Nao salvou");
        return;
      }

      startTransition(() => router.refresh());
    } catch {
      setError("Nao salvou");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2 md:items-end">
      <div className="flex flex-wrap gap-1.5">
        {ACTIONS.map(({ action, label, icon: Icon, tone }) => (
          <button
            key={action}
            type="button"
            title={label}
            aria-label={label}
            disabled={busy}
            onClick={() => submit(action)}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-md border text-text-muted transition-colors disabled:cursor-wait disabled:opacity-50",
              pendingAction === action ? "bg-[var(--material-active)]" : "",
              tone === "success"
                ? "border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-300"
                : tone === "muted"
                  ? "border-border-subtle hover:bg-[var(--material-active)]"
                  : "border-primary/25 hover:bg-primary/10 hover:text-primary",
            )}
          >
            <Icon size={14} />
          </button>
        ))}
      </div>
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
}
