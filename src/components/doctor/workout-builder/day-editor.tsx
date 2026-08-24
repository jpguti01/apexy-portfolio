'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ExercisePicker } from './exercise-picker';
import { ExerciseVolumeHeatmap } from '@/components/exercises/exercise-volume-heatmap';
import type { MuscleVolume } from '@/lib/exercises/volume-score';
import type { Tier } from '@/lib/tiers';
import {
  DAYS_PT_LABEL,
  type DayKey,
  type EditablePlan,
  type EditableExercise,
  type LibraryExercise,
} from './builder-shell';

type Props = {
  day: DayKey;
  plan: EditablePlan;
  library: LibraryExercise[];
  onChangePlan: (updater: (prev: EditablePlan) => EditablePlan) => void;
  onCreatePlan: () => void;
  onDeletePlan: () => void;
  mediaEnabled?: boolean;
  doctorTier?: Tier;
  smartBuilderEnabled?: boolean;
  patientContraindications?: string[];
};

export function DayEditor({ day, plan, library, onChangePlan, onCreatePlan, onDeletePlan, mediaEnabled = false, doctorTier = 'master', smartBuilderEnabled = false, patientContraindications = [] }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [heatmap, setHeatmap] = useState<Record<string, MuscleVolume>>({});
  const exercises = useMemo(() => plan?.exercises ?? [], [plan?.exercises]);

  useEffect(() => {
    if (!smartBuilderEnabled) {
      setHeatmap({});
      return;
    }
    const forApi = exercises
      .filter((e) => e.library_id)
      .map((e) => ({ library_id: e.library_id, sets: e.sets ?? 0 }));
    if (forApi.length === 0) {
      setHeatmap({});
      return;
    }
    let cancelled = false;
    fetch('/api/exercises/volume-heatmap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exercises: forApi }),
    })
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setHeatmap(d.muscles ?? {}); })
      .catch(() => { if (!cancelled) setHeatmap({}); });
    return () => { cancelled = true; };
  }, [exercises, smartBuilderEnabled]);

  if (!plan) {
    return (
      <div
        data-design="2.0"
        className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center min-w-0"
      >
        <p className="text-sm text-text-muted">Sem plano em {DAYS_PT_LABEL[day]}.</p>
        <button
          onClick={onCreatePlan}
          className="mt-3 inline-flex items-center gap-1 bg-brand-primary text-on-primary text-xs font-medium rounded-input px-3 py-1.5"
        >
          <Plus size={12} />
          Criar plano pra este dia
        </button>
      </div>
    );
  }

  function addExercise(lib: LibraryExercise | null) {
    onChangePlan((prev) =>
      prev
        ? {
            ...prev,
            exercises: [
              ...prev.exercises,
              {
                id: crypto.randomUUID(),
                isNew: true,
                name: lib?.name ?? '',
                sets: lib?.default_sets ?? 3,
                reps: lib?.default_reps ?? '8-12',
                rest_seconds: lib?.default_rest_seconds ?? 60,
                notes: null,
                library_id: lib?.id ?? null,
              },
            ],
          }
        : prev,
    );
    setPickerOpen(false);
  }

  function updateExercise(id: string, patch: Partial<EditableExercise>) {
    onChangePlan((prev) =>
      prev
        ? {
            ...prev,
            exercises: prev.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)),
          }
        : prev,
    );
  }

  function removeExercise(id: string) {
    onChangePlan((prev) =>
      prev
        ? {
            ...prev,
            exercises: prev.exercises.filter((e) => e.id !== id),
          }
        : prev,
    );
  }

  return (
    <div
      data-design="2.0"
      className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5 min-w-0 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-syne font-bold text-text-primary text-sm">{DAYS_PT_LABEL[day]}</h3>
        <button
          onClick={onDeletePlan}
          className="text-[10px] text-text-muted hover:text-red-400 inline-flex items-center gap-1"
        >
          <X size={11} />
          Apagar plano deste dia
        </button>
      </div>

      <div className="space-y-2">
        <label className="block text-xs">
          <span className="text-text-muted">Título</span>
          <input
            type="text"
            value={plan.title}
            onChange={(e) =>
              onChangePlan((prev) => (prev ? { ...prev, title: e.target.value } : prev))
            }
            placeholder="Ex: Push (peito + ombro + tríceps)"
            className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-2 py-1.5 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]"
          />
        </label>
        <label className="block text-xs">
          <span className="text-text-muted">Descrição (opcional)</span>
          <textarea
            value={plan.description ?? ''}
            onChange={(e) =>
              onChangePlan((prev) =>
                prev ? { ...prev, description: e.target.value || null } : prev,
              )
            }
            rows={2}
            className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-2 py-1.5 text-xs text-text-primary outline-none focus:border-[var(--color-border-mid)] resize-none"
          />
        </label>
      </div>

      <div className="pt-3 border-t border-[var(--color-hairline)]">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-[9px] uppercase tracking-widest text-text-muted/70">
            Exercícios ({plan.exercises.length})
          </h4>
          <button
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1 bg-brand-primary text-on-primary text-xs font-medium rounded-input px-3 py-1.5"
          >
            <Plus size={12} />
            Adicionar exercício
          </button>
        </div>

        {plan.exercises.length === 0 ? (
          <p className="text-xs text-text-muted italic text-center py-4">
            Nenhum exercício neste dia.
          </p>
        ) : (
          <ul className="space-y-2">
            {plan.exercises.map((e, i) => (
              <li
                key={e.id}
                className="bg-[var(--material-card)] border border-[var(--color-hairline)] rounded p-3"
              >
                <div className="flex items-center justify-between mb-2 gap-2">
                  <input
                    type="text"
                    value={e.name}
                    onChange={(ev) => updateExercise(e.id, { name: ev.target.value })}
                    placeholder="Nome do exercício"
                    className="flex-1 bg-transparent border-b border-[var(--color-hairline)] focus:border-brand-primary text-sm text-text-primary outline-none px-1 py-0.5"
                  />
                  <span className="text-[10px] text-text-muted/60">#{i + 1}</span>
                  <button
                    onClick={() => removeExercise(e.id)}
                    className="text-text-muted hover:text-red-400"
                    aria-label="Remover"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block text-[10px]">
                    <span className="text-text-muted">Sets</span>
                    <input
                      type="number"
                      min={1}
                      value={e.sets ?? ''}
                      onChange={(ev) =>
                        updateExercise(e.id, {
                          sets: ev.target.value ? parseInt(ev.target.value) : null,
                        })
                      }
                      className="mt-0.5 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary outline-none tabular-nums"
                    />
                  </label>
                  <label className="block text-[10px]">
                    <span className="text-text-muted">Reps</span>
                    <input
                      type="text"
                      value={e.reps ?? ''}
                      onChange={(ev) => updateExercise(e.id, { reps: ev.target.value || null })}
                      placeholder="8-12"
                      className="mt-0.5 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary outline-none"
                    />
                  </label>
                  <label className="block text-[10px]">
                    <span className="text-text-muted">Rest (s)</span>
                    <input
                      type="number"
                      min={0}
                      value={e.rest_seconds ?? ''}
                      onChange={(ev) =>
                        updateExercise(e.id, {
                          rest_seconds: ev.target.value ? parseInt(ev.target.value) : null,
                        })
                      }
                      className="mt-0.5 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary outline-none tabular-nums"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={e.notes ?? ''}
                  onChange={(ev) => updateExercise(e.id, { notes: ev.target.value || null })}
                  placeholder="Notas (opcional)"
                  className="mt-2 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-2 py-1 text-xs text-text-primary outline-none focus:border-[var(--color-border-mid)]"
                />
              </li>
            ))}
          </ul>
        )}

        {smartBuilderEnabled && plan.exercises.some((e) => e.library_id) && (
          <div className="mt-3">
            <ExerciseVolumeHeatmap muscles={heatmap} />
          </div>
        )}
      </div>

      {pickerOpen && (
        <ExercisePicker
          library={library}
          onPick={addExercise}
          onCancel={() => setPickerOpen(false)}
          mediaEnabled={mediaEnabled}
          doctorTier={doctorTier}
          patientContraindications={patientContraindications}
        />
      )}
    </div>
  );
}
