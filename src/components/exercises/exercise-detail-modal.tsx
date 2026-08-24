"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, AlertTriangle } from "lucide-react";
import type { Tables } from "@/types/database";
import { resolveExerciseMedia } from "@/lib/exercises/media";
import { Exercise3DViewer } from "./exercise-3d-viewer";

type Exercise = Tables<"exercise_library">;

interface Props {
  exercise: Exercise | null;
  onClose: () => void;
}

const DIFFICULTY_LABEL: Record<string, string> = {
  iniciante: "Iniciante",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

const DIFFICULTY_DOTS: Record<string, number> = {
  iniciante: 1,
  intermediario: 2,
  avancado: 3,
};

const MOVEMENT_PATTERN_LABEL: Record<string, string> = {
  push: "Empurrar",
  pull: "Puxar",
  squat: "Agachar",
  hinge: "Dobradiça de quadril",
  lunge: "Avanço",
  carry: "Carregar",
  rotation: "Rotação",
  core: "Core",
};

const MECHANIC_LABEL: Record<string, string> = {
  composto: "Composto",
  isolado: "Isolado",
};

const PLANE_LABEL: Record<string, string> = {
  sagital: "Sagital",
  frontal: "Frontal",
  transversal: "Transversal",
};

function joinList(items: string[] | null | undefined): string[] {
  return (items ?? []).filter(Boolean);
}

export function ExerciseDetailModal({ exercise, onClose }: Props) {
  // SSR-safe: só monta no client (createPortal precisa de document.body)
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Esc fecha
  useEffect(() => {
    if (!exercise) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exercise, onClose]);

  // Trava scroll body
  useEffect(() => {
    if (!exercise) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [exercise]);

  if (!exercise || !mounted) return null;

  const primary = joinList(exercise.primary_muscles);
  const secondary = joinList(exercise.secondary_muscles);
  const steps = joinList(exercise.execution_steps);
  const mistakes = joinList(exercise.common_mistakes);
  const contraindications = joinList(exercise.contraindications);
  const tags = joinList(exercise.tags);
  const media = resolveExerciseMedia(exercise);

  const difficulty = exercise.difficulty ?? null;
  const dots = difficulty ? DIFFICULTY_DOTS[difficulty] ?? 0 : 0;

  // Modal via createPortal pra document.body — escapa stacking context
  // do layout pai (que pode ter transform/filter criando containing
  // block pra fixed positioning).
  const modalContent = (
    <>
      {/* Backdrop separado, fullscreen, clique fora fecha */}
      <div
        onClick={onClose}
        role="presentation"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9998,
          backgroundColor: "rgba(0, 0, 0, 0.7)",
          backdropFilter: "blur(4px)",
        }}
      />
      {/* Modal posicionado absoluto centro absoluto */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exercise-modal-title"
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 9999,
          width: "calc(100% - 2rem)",
          maxWidth: "768px",
          maxHeight: "calc(100vh - 2rem)",
          overflowY: "auto",
          backgroundColor: "var(--color-surface, #0f1119)",
          border: "1px solid var(--color-border, rgba(255,255,255,0.08))",
          borderRadius: "14px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            zIndex: 10,
            width: "32px",
            height: "32px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "9999px",
            backgroundColor: "var(--color-surface, #0f1119)",
            border: "1px solid var(--color-border, rgba(255,255,255,0.08))",
            color: "var(--color-text-muted, rgba(255,255,255,0.6))",
            cursor: "pointer",
          }}
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Coluna esquerda: demonstracao visual */}
          <div>
            <Exercise3DViewer
              modelUrl={media.modelUrl}
              animationClip={media.animationClip}
              cameraPreset={media.cameraPreset}
              speed={media.playbackSpeed}
              posterUrl={media.posterUrl}
              previewUrl={media.previewUrl}
              instructions={steps}
              alt={exercise.name}
            />
          </div>

          {/* Coluna direita: título + taxonomia + músculos */}
          <div className="space-y-4">
            <div>
              <h2 id="exercise-modal-title" className="text-2xl font-display font-semibold text-text-primary leading-tight">
                {exercise.name}
              </h2>
              {exercise.equipment ? (
                <p className="text-sm text-text-muted mt-1">
                  {exercise.muscle_group} · {exercise.equipment}
                </p>
              ) : (
                <p className="text-sm text-text-muted mt-1">{exercise.muscle_group}</p>
              )}
            </div>

            {(primary.length > 0 || secondary.length > 0) && (
              <div>
                <p className="text-xs uppercase tracking-wider text-text-faint mb-2">Grupos musculares</p>
                <ul className="space-y-1 text-sm">
                  {primary.map((m) => (
                    <li key={`p-${m}`} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
                      <span className="text-text-primary">{m}</span>
                      <span className="text-xs text-text-faint">primário</span>
                    </li>
                  ))}
                  {secondary.map((m) => (
                    <li key={`s-${m}`} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-text-faint" />
                      <span className="text-text-muted">{m}</span>
                      <span className="text-xs text-text-faint">secundário</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs">
              {exercise.movement_pattern && (
                <div>
                  <p className="text-text-faint">Padrão</p>
                  <p className="text-text-primary font-medium">
                    {MOVEMENT_PATTERN_LABEL[exercise.movement_pattern] ?? exercise.movement_pattern}
                  </p>
                </div>
              )}
              {exercise.mechanic && (
                <div>
                  <p className="text-text-faint">Mecânica</p>
                  <p className="text-text-primary font-medium">
                    {MECHANIC_LABEL[exercise.mechanic] ?? exercise.mechanic}
                  </p>
                </div>
              )}
              {difficulty && (
                <div>
                  <p className="text-text-faint">Dificuldade</p>
                  <p className="text-text-primary font-medium flex items-center gap-1">
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={
                          n <= dots
                            ? "w-1.5 h-1.5 rounded-full bg-brand-primary"
                            : "w-1.5 h-1.5 rounded-full bg-[var(--color-border)]"
                        }
                      />
                    ))}
                    <span className="ml-1">{DIFFICULTY_LABEL[difficulty] ?? difficulty}</span>
                  </p>
                </div>
              )}
              <div>
                <p className="text-text-faint">Unilateral</p>
                <p className="text-text-primary font-medium">{exercise.unilateral ? "Sim" : "Não"}</p>
              </div>
              {exercise.plane_of_motion && (
                <div>
                  <p className="text-text-faint">Plano</p>
                  <p className="text-text-primary font-medium">
                    {PLANE_LABEL[exercise.plane_of_motion] ?? exercise.plane_of_motion}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Faixa inferior */}
        <div className="px-6 pb-6 space-y-5 border-t border-[var(--color-border)] pt-5">
          {steps.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-text-faint mb-2">Execução</p>
              <ol className="space-y-2 text-sm text-text-primary">
                {steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand-primary-soft-15 border border-brand-primary-soft-30 flex items-center justify-center text-[11px] font-medium text-brand-primary">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {mistakes.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-wider text-text-faint mb-2">Erros comuns</p>
                <ul className="space-y-1 text-sm text-text-primary">
                  {mistakes.map((m) => (
                    <li key={m} className="flex gap-2">
                      <span className="text-text-faint">•</span>
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-3 text-sm">
              {exercise.breathing_pattern && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-text-faint mb-1">Respiração</p>
                  <p className="text-text-primary">{exercise.breathing_pattern}</p>
                </div>
              )}
              {exercise.tempo_default && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-text-faint mb-1">Tempo</p>
                  <p className="text-text-primary font-mono">{exercise.tempo_default}</p>
                </div>
              )}
              {exercise.rpe_range && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-text-faint mb-1">RPE</p>
                  <p className="text-text-primary">{exercise.rpe_range}</p>
                </div>
              )}
            </div>
          </div>

          <div className="hidden">
            <div>
              <p className="text-xs text-text-faint uppercase tracking-wider">Sets</p>
              <p className="text-base font-medium text-text-primary mt-0.5">
                {exercise.default_sets ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-faint uppercase tracking-wider">Reps</p>
              <p className="text-base font-medium text-text-primary mt-0.5">
                {exercise.default_reps ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-faint uppercase tracking-wider">Descanso</p>
              <p className="text-base font-medium text-text-primary mt-0.5">
                {exercise.default_rest_seconds != null ? `${exercise.default_rest_seconds}s` : "—"}
              </p>
            </div>
          </div>

          {contraindications.length > 0 && (
            <div className="rounded-card border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5 p-3">
              <p className="text-xs uppercase tracking-wider text-[var(--color-danger)] mb-2 flex items-center gap-1">
                <AlertTriangle size={12} aria-hidden="true" />
                Contraindicações
              </p>
              <ul className="space-y-1 text-sm text-text-primary">
                {contraindications.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--color-border)]">
              {tags.map((t) => (
                <span
                  key={t}
                  className="text-xs text-text-muted bg-app-bg border border-[var(--color-border)] rounded-full px-2.5 py-1"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );

  return createPortal(modalContent, document.body);
}
