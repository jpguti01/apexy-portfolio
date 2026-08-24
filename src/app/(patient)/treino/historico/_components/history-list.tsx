"use client";

import { useState } from "react";
import type { HistoryCompletion } from "@/lib/workout-history/types";
import { EmptyState } from "@/components/ui/empty-state";
import { Dumbbell } from "lucide-react";
import { HistoryListCard } from "./history-list-card";

interface Props {
  initialItems: HistoryCompletion[];
  initialHasMore: boolean;
}

const PAGE_LIMIT = 30;

export function HistoryList({ initialItems, initialHasMore }: Props) {
  const [items, setItems] = useState<HistoryCompletion[]>(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = new Date();

  async function loadMore() {
    if (loading || !hasMore) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/workout/history?offset=${items.length}&limit=${PAGE_LIMIT}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Falha ao carregar");
      const newItems = (data.items as HistoryCompletion[]) ?? [];
      setItems((prev) => [...prev, ...newItems]);
      setHasMore(Boolean(data.hasMore));
    } catch (e: unknown) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        compact
        icon={Dumbbell}
        eyebrow="Sem registros ainda"
        title="Sua curva de treino começa no primeiro check"
        description="Execute o treino de hoje para desbloquear volume, frequência e evolução semanal neste histórico."
        action={{ label: "Abrir treino de hoje", href: "/treino" }}
      />
    );
  }

  return (
    <div className="space-y-3">
      {items.map((c) => (
        <HistoryListCard key={c.id} completion={c} today={today} />
      ))}
      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          aria-busy={loading}
          className="w-full h-11 rounded-card border border-[var(--color-border)] text-sm text-text-primary disabled:opacity-50"
        >
          {loading ? "Carregando..." : "Carregar mais"}
        </button>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger text-center">{error}</p>
      )}
    </div>
  );
}
