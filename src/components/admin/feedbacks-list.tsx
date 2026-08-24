"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Star, Check, Archive, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

type FeedbackRow = {
  id: string;
  rating: number;
  category: string;
  message: string;
  improvement: string | null;
  context: unknown;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  user_id: string;
  profiles: {
    id: string;
    name: string | null;
    avatar_url: string | null;
    role: string;
  } | null;
};

const STATUS_TABS: { value: "new" | "reviewed" | "archived" | "all"; label: string }[] = [
  { value: "new", label: "Novos" },
  { value: "reviewed", label: "Revisados" },
  { value: "archived", label: "Arquivados" },
  { value: "all", label: "Todos" },
];

const CATEGORIES: { value: string; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "geral", label: "Geral" },
  { value: "sugestao", label: "Sugestão" },
  { value: "bug", label: "Problema" },
  { value: "elogio", label: "Elogio" },
];

const CATEGORY_COLORS: Record<string, string> = {
  geral: "bg-[var(--material-active)] text-text-muted",
  sugestao: "bg-[#d4f56a]/15 text-[#d4f56a]",
  bug: "bg-danger/15 text-danger",
  elogio: "bg-[#F5C84C]/15 text-[#F5C84C]",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function contextPath(ctx: unknown): string | null {
  if (ctx && typeof ctx === "object" && "path" in ctx) {
    const p = (ctx as { path?: unknown }).path;
    if (typeof p === "string") return p;
  }
  return null;
}

interface Props {
  feedbacks: FeedbackRow[];
  currentStatus: "new" | "reviewed" | "archived" | "all";
  currentCategory: string;
}

export function FeedbacksList({ feedbacks, currentStatus, currentCategory }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  function setFilter(key: "status" | "category", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "new" && key === "status") params.delete("status");
    else if (value === "all" && key === "category") params.delete("category");
    else params.set(key, value);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  async function updateStatus(id: string, status: "new" | "reviewed" | "archived") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/feedback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("falha ao atualizar");
      startTransition(() => router.refresh());
    } catch (e) {
      console.error(e);
      alert("Não foi possível atualizar o feedback.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-6 mb-6 pb-4 border-b border-[var(--color-border)]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-text-muted mb-2 font-semibold">
            Status
          </p>
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => {
              const active = currentStatus === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setFilter("status", tab.value)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full border text-sm font-medium transition-all",
                    active
                      ? "bg-brand-primary/10 border-brand-primary text-text-primary"
                      : "bg-surface border-[var(--color-border)] text-text-muted hover:border-white/20 hover:text-text-primary"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-text-muted mb-2 font-semibold">
            Categoria
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = currentCategory === c.value;
              return (
                <button
                  key={c.value}
                  onClick={() => setFilter("category", c.value)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full border text-sm font-medium transition-all",
                    active
                      ? "bg-brand-primary/10 border-brand-primary text-text-primary"
                      : "bg-surface border-[var(--color-border)] text-text-muted hover:border-white/20 hover:text-text-primary"
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {feedbacks.length === 0 ? (
        <div className="p-8 rounded-cardLg bg-surface border border-[var(--color-border)] text-center text-sm text-text-muted">
          Nenhum feedback nessa combinação de filtros.
        </div>
      ) : (
        <ul className="space-y-3">
          {feedbacks.map((f) => {
            const busy = busyId === f.id || isPending;
            const path = contextPath(f.context);
            return (
              <li
                key={f.id}
                className="p-5 rounded-cardLg bg-surface border border-[var(--color-border)]"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[var(--material-active)] flex items-center justify-center flex-shrink-0 text-sm font-semibold text-text-primary">
                      {(f.profiles?.name ?? "?").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary truncate">
                        {f.profiles?.name ?? "Sem nome"}{" "}
                        <span className="text-text-muted font-normal text-xs">
                          · {f.profiles?.role ?? "user"}
                        </span>
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {formatDate(f.created_at)}
                        {path ? ` · ${path}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={14}
                          className={
                            n <= f.rating
                              ? "fill-[#F5C84C] text-[#F5C84C]"
                              : "text-text-muted/40"
                          }
                        />
                      ))}
                    </div>
                    <span
                      className={cn(
                        "text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full",
                        CATEGORY_COLORS[f.category] ?? CATEGORY_COLORS.geral
                      )}
                    >
                      {f.category}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-text-primary whitespace-pre-wrap leading-relaxed">
                  {f.message}
                </p>

                {f.improvement && (
                  <div className="mt-3 pt-3 border-t border-[var(--color-hairline)]">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-text-muted mb-1 font-semibold">
                      Sugestão de melhoria
                    </p>
                    <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                      {f.improvement}
                    </p>
                  </div>
                )}

                <div className="mt-4 flex items-center gap-2">
                  {f.status === "new" && (
                    <>
                      <button
                        onClick={() => updateStatus(f.id, "reviewed")}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-input bg-[#d4f56a]/10 border border-[#d4f56a]/30 text-[#d4f56a] text-xs font-semibold hover:bg-[#d4f56a]/20 transition-colors disabled:opacity-50"
                      >
                        <Check size={14} /> Marcar como revisado
                      </button>
                      <button
                        onClick={() => updateStatus(f.id, "archived")}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-input bg-[var(--material-control)] border border-[var(--color-border)] text-text-muted text-xs font-semibold hover:text-text-primary transition-colors disabled:opacity-50"
                      >
                        <Archive size={14} /> Arquivar
                      </button>
                    </>
                  )}
                  {f.status === "reviewed" && (
                    <>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-input bg-[#d4f56a]/10 text-[#d4f56a] text-xs font-semibold">
                        <Check size={14} /> Revisado
                        {f.reviewed_at ? ` em ${formatDate(f.reviewed_at)}` : ""}
                      </span>
                      <button
                        onClick={() => updateStatus(f.id, "archived")}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-input bg-[var(--material-control)] border border-[var(--color-border)] text-text-muted text-xs font-semibold hover:text-text-primary transition-colors disabled:opacity-50"
                      >
                        <Archive size={14} /> Arquivar
                      </button>
                    </>
                  )}
                  {f.status === "archived" && (
                    <>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-input bg-[var(--material-control)] text-text-muted text-xs font-semibold">
                        <Archive size={14} /> Arquivado
                      </span>
                      <button
                        onClick={() => updateStatus(f.id, "new")}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-input bg-[var(--material-control)] border border-[var(--color-border)] text-text-muted text-xs font-semibold hover:text-text-primary transition-colors disabled:opacity-50"
                      >
                        <Undo2 size={14} /> Reabrir
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
