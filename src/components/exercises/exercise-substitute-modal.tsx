"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Repeat, Loader2 } from "lucide-react";

interface Substitute {
  id: string;
  name: string;
  muscle_group: string;
  equipment: string | null;
  movement_pattern: string | null;
  mechanic: string | null;
  primary_muscles: string[] | null;
  secondary_muscles: string[] | null;
  required_tier: string | null;
  default_sets: number | null;
  default_reps: string | null;
  default_rest_seconds: number | null;
  preview_url: string | null;
  thumbnail_url: string | null;
  image_start_url?: string | null;
  image_end_url?: string | null;
  media_source?: string | null;
  media_review_status?: string | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  sourceLibraryId: string | null;
  sourceName: string;
  excludeEquipment?: string[];
  onPick: (sub: Substitute) => void;
}

export function ExerciseSubstituteModal({
  open,
  onClose,
  sourceLibraryId,
  sourceName,
  excludeEquipment,
  onPick,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [substitutes, setSubstitutes] = useState<Substitute[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !sourceLibraryId) return;
    setLoading(true);
    setError(null);
    fetch("/api/exercises/substitute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exercise_id: sourceLibraryId, exclude_equipment: excludeEquipment ?? [] }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setError(d.error);
        } else {
          setSubstitutes(d.substitutes ?? []);
        }
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [open, sourceLibraryId, excludeEquipment]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <motion.div
            initial={{ y: 12, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="substitute-modal-title"
            className="relative w-full max-w-md bg-surface border border-[var(--color-border)] rounded-card shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
          >
            <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat size={14} className="text-brand-primary" aria-hidden="true" />
                <h2 id="substitute-modal-title" className="text-sm font-semibold text-text-primary">
                  Substitutos para <span className="text-brand-primary">{sourceName}</span>
                </h2>
              </div>
              <button onClick={onClose} aria-label="Fechar" className="text-text-muted hover:text-text-primary">
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading && (
                <div className="p-6 flex flex-col items-center text-text-muted text-xs gap-2">
                  <Loader2 size={20} className="animate-spin text-brand-primary" aria-hidden="true" />
                  Buscando substitutos...
                </div>
              )}
              {!loading && error && (
                <p className="p-4 text-xs text-danger">Erro: {error}</p>
              )}
              {!loading && !error && substitutes.length === 0 && (
                <p className="p-6 text-xs text-text-muted text-center">
                  Nenhum substituto encontrado para este movimento.
                </p>
              )}
              {!loading && substitutes.length > 0 && (
                <ul>
                  {substitutes.map((s) => (
                    <li key={s.id} className="border-b border-[var(--color-border)] last:border-b-0">
                      <button
                        onClick={() => {
                          onPick(s);
                          onClose();
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-app-bg flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-text-primary truncate">{s.name}</p>
                          <p className="text-[10px] text-text-muted truncate">
                            {[s.muscle_group, s.equipment].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <Repeat size={11} className="text-text-faint flex-shrink-0" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export type { Substitute };
