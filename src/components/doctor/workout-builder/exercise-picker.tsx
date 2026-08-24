'use client';

import { useState } from 'react';
import { Search, Lock } from 'lucide-react';
import type { LibraryExercise } from './builder-shell';
import { ExerciseCardPopover } from "@/components/exercises/exercise-card-popover";
import { UpgradeProExerciseModal } from "@/components/doctor/upgrade-pro-exercise-modal";
import { resolveExerciseMedia } from "@/lib/exercises/media";
import { hasAtLeastTier, type Tier } from "@/lib/tiers";

type Props = {
  library: LibraryExercise[];
  onPick: (lib: LibraryExercise | null) => void;
  onCancel: () => void;
  mediaEnabled?: boolean;
  doctorTier?: Tier;
  patientContraindications?: string[];
};

export function ExercisePicker({ library, onPick, onCancel, mediaEnabled = false, doctorTier = "master", patientContraindications = [] }: Props) {
  const [q, setQ] = useState('');
  const [upgradeFor, setUpgradeFor] = useState<{ name: string; tier: "pro" | "master" } | null>(null);
  const hasPro = hasAtLeastTier(doctorTier, "pro");
  const filtered = q.trim()
    ? library.filter((e) =>
        `${e.name} ${e.muscle_group} ${e.equipment ?? ''}`
          .toLowerCase()
          .includes(q.toLowerCase()),
      )
    : library;
  const visible = patientContraindications.length === 0
    ? filtered
    : filtered.filter((e) => {
        const exC = e.contraindications ?? [];
        if (exC.length === 0) return true;
        return !exC.some((c) => patientContraindications.includes(c));
      });

  return (
    <div
      data-design="2.0"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="bg-surface border border-[var(--color-border-mid)] rounded-card max-w-lg w-full max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[var(--color-hairline)]">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              autoFocus
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar exercício…"
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input pl-9 pr-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]"
            />
          </div>
          <button
            onClick={() => onPick(null)}
            className="mt-2 text-[10px] text-text-muted hover:text-brand-primary"
          >
            Ou adicionar manualmente (sem usar a biblioteca)
          </button>
        </div>
        <ul className="flex-1 overflow-y-auto p-2">
          {visible.length === 0 && (
            <p className="p-4 text-xs text-text-muted text-center">
              Nenhum exercício na biblioteca. Use &quot;manualmente&quot;.
            </p>
          )}
          {visible.slice(0, 100).map((e) => {
            const isPro = e.required_tier === "pro" || e.required_tier === "master";
            const locked = isPro && !hasPro;
            const media = resolveExerciseMedia(e);
            return (
              <li key={e.id}>
                <ExerciseCardPopover
                  previewUrl={media.previewUrl}
                  thumbnailUrl={media.posterUrl}
                  name={e.name}
                  enabled={mediaEnabled}
                >
                  <button
                    onClick={() => {
                      if (locked) {
                        setUpgradeFor({ name: e.name, tier: (e.required_tier as "pro" | "master") ?? "pro" });
                      } else {
                        onPick(e);
                      }
                    }}
                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-[var(--material-control)] flex items-center justify-between"
                  >
                    <span className="text-text-primary flex items-center gap-1.5">
                      {e.name}
                      {locked && (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold rounded-full px-1.5 py-0.5 bg-brand-primary-soft-15 text-brand-primary">
                          <Lock size={9} aria-hidden="true" />
                          {e.required_tier === "master" ? "Master" : "Pro"}
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-text-muted">
                      {[e.muscle_group, e.equipment].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                </ExerciseCardPopover>
              </li>
            );
          })}
        </ul>
      </div>
      <UpgradeProExerciseModal
        open={upgradeFor !== null}
        onClose={() => setUpgradeFor(null)}
        exerciseName={upgradeFor?.name}
        requiredTier={upgradeFor?.tier}
      />
    </div>
  );
}
