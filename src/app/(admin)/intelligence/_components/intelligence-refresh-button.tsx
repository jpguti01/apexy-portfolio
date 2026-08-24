"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export function IntelligenceRefreshButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = isRefreshing || isPending;

  async function refreshNow() {
    if (busy) return;
    setError(null);
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/admin/intelligence/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok && response.status !== 207) {
        setError("Falha ao atualizar");
        return;
      }

      startTransition(() => router.refresh());
    } catch {
      setError("Falha ao atualizar");
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={refreshNow}
        disabled={busy}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-md border border-border-subtle bg-[var(--material-card)] px-3 text-sm font-semibold text-text-primary",
          "transition-colors hover:bg-[var(--material-active)] disabled:cursor-wait disabled:opacity-60",
        )}
      >
        <RefreshCw size={16} className={busy ? "animate-spin" : undefined} />
        Atualizar agora
      </button>
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
}
