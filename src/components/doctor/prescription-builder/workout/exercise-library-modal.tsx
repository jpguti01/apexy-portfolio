"use client";

import { useState, useMemo } from "react";
import { BookOpen, Lock, Search, X } from "lucide-react";
import { useLibrary, filterItems } from "@/lib/prescription-builder/library-provider";
import type { Tables } from "@/types/database";
import { cn } from "@/lib/utils";
import { resolveExerciseMedia } from "@/lib/exercises/media";
import { MUSCLE_GROUPS } from "./catalogs";
import { ExerciseCardPopover } from "@/components/exercises/exercise-card-popover";
import { UpgradeProExerciseModal } from "@/components/doctor/upgrade-pro-exercise-modal";
import { hasAtLeastTier, type Tier } from "@/lib/tiers";

type LibraryExercise = Tables<"exercise_library">;

interface Props {
  open: boolean;
  onClose: () => void;
  onPickMany: (picks: LibraryExercise[]) => void;
  mediaEnabled?: boolean;
  doctorTier?: Tier;
  patientContraindications?: string[];
}

export function ExerciseLibraryModal({ open, onClose, onPickMany, mediaEnabled = false, doctorTier = "master", patientContraindications = [] }: Props) {
  const { exercises } = useLibrary();
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState<string>("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [upgradeFor, setUpgradeFor] = useState<{ name: string; tier: "pro" | "master" } | null>(null);
  const hasPro = hasAtLeastTier(doctorTier, "pro");

  const filtered = useMemo(() => {
    let list = exercises;
    if (muscle) list = list.filter((e) => e.muscle_group === muscle);
    if (search.trim()) list = filterItems(list, search, 100);
    if (patientContraindications.length > 0) {
      list = list.filter((e) => {
        const exC = e.contraindications ?? [];
        if (exC.length === 0) return true;
        return !exC.some((c) => patientContraindications.includes(c));
      });
    }
    return list;
  }, [exercises, search, muscle, patientContraindications]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function commit() {
    const picks = exercises.filter((e) => selected.has(e.id));
    onPickMany(picks);
    setSelected(new Set());
    onClose();
  }

  if (!open) return null;

  return (
    <>
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center md:p-4" onClick={onClose}>
      <div
        className="bg-surface w-full md:max-w-2xl max-h-screen md:max-h-[80vh] flex flex-col md:rounded-card md:border md:border-[var(--color-border)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen size={14} className="text-[#A855F7]" />
            <p className="text-sm font-semibold text-text-primary">Biblioteca de exercícios</p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-text-muted hover:text-text-primary"><X size={16} /></button>
        </div>

        <div className="p-4 border-b border-[var(--color-border)] space-y-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar exercício..."
              className="w-full bg-background border border-[var(--color-border)] rounded-input pl-8 pr-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            <button type="button" onClick={() => setMuscle("")} className={cn("text-[11px] px-2.5 py-1 rounded-badge border", !muscle ? "bg-[#A855F7]/10 text-[#A855F7] border-[#A855F7]/30" : "text-text-muted border-[var(--color-border)]")}>Todos</button>
            {MUSCLE_GROUPS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMuscle(m)}
                className={cn("text-[11px] px-2.5 py-1 rounded-badge border", muscle === m ? "bg-[#A855F7]/10 text-[#A855F7] border-[#A855F7]/30" : "text-text-muted border-[var(--color-border)]")}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--color-hairline)]">
          {filtered.map((ex) => {
            const isSel = selected.has(ex.id);
            const isPro = ex.required_tier === "pro" || ex.required_tier === "master";
            const locked = isPro && !hasPro;
            const media = resolveExerciseMedia(ex);
            return (
              <ExerciseCardPopover
                key={ex.id}
                previewUrl={media.previewUrl}
                thumbnailUrl={media.posterUrl}
                name={ex.name}
                enabled={mediaEnabled}
              >
                <div
                  onClick={() => {
                    if (locked) {
                      setUpgradeFor({ name: ex.name, tier: (ex.required_tier as "pro" | "master") ?? "pro" });
                    }
                  }}
                  className={cn(
                    "px-4 py-3 flex items-center gap-3",
                    isSel && "bg-[#A855F7]/[0.04]",
                    locked && "opacity-60 cursor-pointer"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isSel}
                    disabled={locked}
                    onChange={() => {
                      if (locked) return;
                      toggle(ex.id);
                    }}
                    className="w-4 h-4 accent-[#A855F7]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-primary flex items-center">
                      <span className="truncate">{ex.name}</span>
                      {locked && (
                        <span className="ml-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold rounded-full px-1.5 py-0.5 bg-brand-primary-soft-15 text-brand-primary">
                          <Lock size={9} aria-hidden="true" />
                          {ex.required_tier === "master" ? "Master" : "Pro"}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      {ex.muscle_group} · {ex.equipment ?? "—"} · {ex.default_sets}x{ex.default_reps} · {ex.default_rest_seconds}s descanso
                    </p>
                  </div>
                </div>
              </ExerciseCardPopover>
            );
          })}
        </div>

        <div className="p-4 border-t border-[var(--color-border)] flex items-center justify-between">
          <p className="text-xs text-text-muted">{selected.size === 0 ? "Selecione um ou mais exercícios" : `${selected.size} selecionado${selected.size > 1 ? "s" : ""}`}</p>
          <button type="button" disabled={selected.size === 0} onClick={commit} className="text-xs font-medium bg-[#A855F7] text-white rounded-input px-4 py-2 disabled:opacity-40">Adicionar todos</button>
        </div>
      </div>
    </div>
    <UpgradeProExerciseModal
      open={upgradeFor !== null}
      onClose={() => setUpgradeFor(null)}
      exerciseName={upgradeFor?.name}
      requiredTier={upgradeFor?.tier}
    />
    </>
  );
}
