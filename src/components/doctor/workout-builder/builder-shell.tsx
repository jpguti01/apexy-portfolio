'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Tier } from '@/lib/tiers';
import { DayTabs } from './day-tabs';
import { DayEditor } from './day-editor';

export const DAYS_PT_KEYS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'] as const;
export type DayKey = (typeof DAYS_PT_KEYS)[number];

export const DAYS_PT_LABEL: Record<DayKey, string> = {
  seg: 'Segunda',
  ter: 'Terça',
  qua: 'Quarta',
  qui: 'Quinta',
  sex: 'Sexta',
  sab: 'Sábado',
  dom: 'Domingo',
};

export type LibraryExercise = {
  id: string;
  name: string;
  muscle_group: string;
  equipment: string | null;
  default_sets: number | null;
  default_reps: string | null;
  default_rest_seconds: number | null;
  preview_url: string | null;
  thumbnail_url: string | null;
  image_start_url?: string | null;
  image_end_url?: string | null;
  media_source?: string | null;
  media_review_status?: string | null;
  required_tier: string | null;
  contraindications: string[] | null;
};

export type EditableExercise = {
  id: string;
  isNew?: boolean;
  name: string;
  sets: number | null;
  reps: string | null;
  rest_seconds: number | null;
  notes: string | null;
  library_id: string | null;
};

export type EditablePlan = {
  id?: string;
  title: string;
  description: string | null;
  exercises: EditableExercise[];
} | null;

type Props = {
  patientId: string;
  patientName: string;
  doctorProfileId: string;
  initialPlansByDay: Record<DayKey, EditablePlan>;
  library: LibraryExercise[];
  mediaEnabled?: boolean;
  doctorTier?: Tier;
  smartBuilderEnabled?: boolean;
  patientContraindications?: string[];
};

export function BuilderShell({
  patientId,
  patientName,
  doctorProfileId,
  initialPlansByDay,
  library,
  mediaEnabled = false,
  doctorTier = 'master',
  smartBuilderEnabled = false,
  patientContraindications = [],
}: Props) {
  const [plansByDay, setPlansByDay] = useState<Record<DayKey, EditablePlan>>(initialPlansByDay);
  const [selectedDay, setSelectedDay] = useState<DayKey>('seg');
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const router = useRouter();

  const currentPlan = plansByDay[selectedDay];

  function updateCurrent(updater: (prev: EditablePlan) => EditablePlan) {
    setPlansByDay((prev) => ({ ...prev, [selectedDay]: updater(prev[selectedDay]) }));
  }

  function save() {
    setError(null);
    start(async () => {
      const sb = createClient();
      try {
        for (const day of DAYS_PT_KEYS) {
          const plan = plansByDay[day];
          if (!plan) continue;
          if (!plan.title.trim()) {
            throw new Error(`Dia ${DAYS_PT_LABEL[day]}: título do plano é obrigatório`);
          }

          let planId = plan.id;
          if (!planId) {
            const { data, error: err } = await sb
              .from('workout_plans')
              .insert({
                patient_id: patientId,
                created_by: doctorProfileId,
                title: plan.title.trim(),
                description: plan.description?.trim() || null,
                day_of_week: day,
                source: 'specialist',
              })
              .select('id')
              .single();
            if (err || !data) throw new Error(`Inserir plano (${day}): ${err?.message ?? 'sem id'}`);
            planId = data.id;
          } else {
            const { error: err } = await sb
              .from('workout_plans')
              .update({
                title: plan.title.trim(),
                description: plan.description?.trim() || null,
              })
              .eq('id', planId);
            if (err) throw new Error(`Atualizar plano (${day}): ${err.message}`);
          }

          await sb.from('workout_plan_exercises').delete().eq('plan_id', planId);
          if (plan.exercises.length > 0) {
            const { error: ex } = await sb.from('workout_plan_exercises').insert(
              plan.exercises.map((e, i) => ({
                plan_id: planId!,
                name: e.name.trim(),
                sets: e.sets,
                reps: e.reps?.trim() || null,
                rest_seconds: e.rest_seconds,
                notes: e.notes?.trim() || null,
                sort_order: i,
                library_id: e.library_id ?? null,
              })),
            );
            if (ex) throw new Error(`Inserir exercícios (${day}): ${ex.message}`);
          }
        }
        setSavedAt(
          new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        );
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    });
  }

  function deleteCurrentDayPlan() {
    if (!currentPlan?.id) {
      updateCurrent(() => null);
      return;
    }
    if (
      !confirm(
        `Apagar plano de ${DAYS_PT_LABEL[selectedDay]}? Os exercícios cadastrados serão removidos.`,
      )
    )
      return;
    start(async () => {
      const sb = createClient();
      const { error: err } = await sb.from('workout_plans').delete().eq('id', currentPlan.id!);
      if (err) {
        setError(err.message);
        return;
      }
      updateCurrent(() => null);
      router.refresh();
    });
  }

  return (
    <div data-design="2.0" className="max-w-7xl mx-auto p-4 md:p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <Link
          href={`/pacientes/${patientId}`}
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
        >
          <ArrowLeft size={12} />
          Voltar pra ficha
        </Link>
        <div className="flex items-center gap-3">
          {savedAt && <span className="text-[10px] text-brand-primary">Salvo às {savedAt}</span>}
          <button
            onClick={save}
            disabled={pending}
            className="inline-flex items-center gap-1.5 bg-brand-primary text-on-primary text-sm font-medium rounded-input px-4 py-2 active:scale-[0.98] disabled:opacity-50"
          >
            <Save size={14} />
            {pending ? 'Salvando…' : 'Salvar plano'}
          </button>
        </div>
      </div>

      <h1 className="text-xl font-syne font-bold text-text-primary mb-4">
        Plano de treino — {patientName}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4">
        <DayTabs selected={selectedDay} plansByDay={plansByDay} onSelect={setSelectedDay} />
        <DayEditor
          day={selectedDay}
          plan={currentPlan}
          library={library}
          onChangePlan={(updater) => updateCurrent(updater)}
          onCreatePlan={() => updateCurrent(() => ({ title: '', description: null, exercises: [] }))}
          onDeletePlan={deleteCurrentDayPlan}
          mediaEnabled={mediaEnabled}
          doctorTier={doctorTier}
          smartBuilderEnabled={smartBuilderEnabled}
          patientContraindications={patientContraindications}
        />
      </div>

      {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
    </div>
  );
}
