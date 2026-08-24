"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  History,
  Plus,
  Play,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CompletionToggle } from "@/components/patient/completions/completion-toggle";
import { CompletionProgress } from "@/components/patient/completions/completion-progress";
import { WorkoutPhotoInput } from "@/components/patient/workout-photo-input";
import { WorkoutPhotoAttacher } from "@/components/patient/workout-photo-attacher";
import { EmptyState } from "@/components/ui/empty-state";
import { appDay } from "@/lib/date/app-day";
import { cn } from "@/lib/utils";
import type { Json } from "@/types/database";

const DAYS = [
  { key: "seg", label: "SEG" },
  { key: "ter", label: "TER" },
  { key: "qua", label: "QUA" },
  { key: "qui", label: "QUI" },
  { key: "sex", label: "SEX" },
  { key: "sab", label: "SÁB" },
  { key: "dom", label: "DOM" },
] as const;

type DayKey = (typeof DAYS)[number]["key"];

const MUSCLE_GROUPS = [
  "Peito",
  "Costas",
  "Pernas",
  "Glúteos",
  "Ombros",
  "Bíceps",
  "Tríceps",
  "Abdômen",
] as const;

const SPLIT_TEMPLATES = [
  { count: 1, label: "1 músculo", hint: "Foco profundo em um grupo." },
  { count: 2, label: "2 músculos", hint: "Combinação clássica e rápida." },
  { count: 3, label: "3 músculos", hint: "Volume moderado para hipertrofia." },
  { count: 4, label: "4 músculos", hint: "Sessão completa com acessórios." },
  { count: 5, label: "5 músculos", hint: "Full body para dia cheio." },
] as const;

const DURATION_OPTIONS = [40, 50, 60, 70] as const;

const WORKOUT_KIND_TEMPLATES = [
  {
    title: "Musculação",
    description: "Séries com carga, progressão e descanso controlado.",
    duration: "60",
    muscles: ["Peito", "Tríceps"],
    notes: "Modelo de musculação: aqueça, registre cargas principais e feche com alongamento leve.",
  },
  {
    title: "Cardio",
    description: "Corrida, bike, escada ou elíptico com zona de esforço.",
    duration: "40",
    muscles: [],
    notes: "Modelo de cardio: registre ritmo, distância ou percepção de esforço.",
  },
  {
    title: "Esporte",
    description: "Futebol, luta, tênis, vôlei ou prática geral.",
    duration: "70",
    muscles: [],
    notes: "Modelo esportivo: registre modalidade, intensidade e como o corpo respondeu.",
  },
  {
    title: "Yoga",
    description: "Mobilidade, respiração, equilíbrio e recuperação.",
    duration: "50",
    muscles: [],
    notes: "Modelo de yoga: registre estilo, foco da sessão e sensação pós-prática.",
  },
  {
    title: "Pilates",
    description: "Core, postura, estabilidade e controle de movimento.",
    duration: "50",
    muscles: ["Abdômen", "Glúteos"],
    notes: "Modelo de pilates: registre foco, aparelhos usados e pontos de controle.",
  },
] as const;

interface Exercise {
  id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  rest_seconds: number | null;
  notes: string | null;
  sort_order: number;
}

interface Plan {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  day_of_week: string | null;
  workout_plan_exercises: Exercise[];
}

interface Completion {
  plan_id: string | null;
  completed_at: string | null;
  logs_json?: Json | null;
}

interface Props {
  patientId: string;
  plans: Plan[];
  completions: Completion[];
  completedPlanIdsToday?: string[];
}

function getTodayKey(): DayKey {
  const map: DayKey[] = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
  return map[new Date(`${appDay()}T12:00:00`).getDay()];
}

function isDayKey(value: string | null): value is DayKey {
  return !!value && DAYS.some((day) => day.key === value);
}

function startOfWeek(): Date {
  const today = new Date(`${appDay()}T12:00:00`);
  const dow = today.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + diff, 0, 0, 0, 0);
}

function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateForDayKey(dayKey: DayKey): string {
  const monday = startOfWeek();
  const offset = DAYS.findIndex((day) => day.key === dayKey);
  const target = new Date(monday);
  target.setDate(monday.getDate() + Math.max(0, offset));
  return formatLocalDate(target);
}

function RegisterAvulsoForm({
  patientId,
  initialDay,
  onDone,
}: {
  patientId: string;
  initialDay: DayKey;
  onDone: (message?: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("60");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [selectedDay, setSelectedDay] = useState<DayKey>(initialDay);
  const [templateCount, setTemplateCount] = useState<number>(2);
  const [selectedMuscles, setSelectedMuscles] = useState<string[]>(["Peito", "Tríceps"]);
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => setSelectedDay(initialDay), [initialDay]);

  function toggleMuscle(group: string) {
    setSelectedMuscles((current) => {
      const next = current.includes(group)
        ? current.filter((item) => item !== group)
        : [...current, group].slice(0, templateCount);
      const suggested = next.length > 0 ? `Treino de ${next.join(" + ")}` : "";
      if (!title || title.startsWith("Treino de ")) setTitle(suggested);
      return next;
    });
  }

  function selectTemplate(count: number) {
    const nextMuscles = MUSCLE_GROUPS.slice(0, count);
    setTemplateCount(count);
    setSelectedMuscles([...nextMuscles]);
    if (!title || title.startsWith("Treino de ")) setTitle(`Treino de ${nextMuscles.join(" + ")}`);
    setDuration(count <= 2 ? "50" : count <= 4 ? "60" : "70");
  }

  function selectKindTemplate(template: (typeof WORKOUT_KIND_TEMPLATES)[number]) {
    const muscles = template.muscles.filter((group) =>
      MUSCLE_GROUPS.includes(group as (typeof MUSCLE_GROUPS)[number])
    );
    setTitle(template.title);
    setDuration(template.duration);
    setNotes(template.notes);
    setSelectedMuscles(muscles);
    setTemplateCount(Math.max(1, muscles.length || 1));
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    startTransition(async () => {
      const completionDate = dateForDayKey(selectedDay);
      const selectedDayLabel = DAYS.find((day) => day.key === selectedDay)?.label ?? selectedDay.toUpperCase();
      const finalTitle = title || (selectedMuscles.length ? `Treino de ${selectedMuscles.join(" + ")}` : "Treino avulso");
      const now = new Date().toISOString();

      const { data: inserted, error } = await supabase.from("workout_completions").insert({
        patient_id: patientId,
        plan_id: null,
        title: finalTitle,
        date: completionDate,
        duration_min: duration ? parseInt(duration, 10) : null,
        completed_at: now,
        started_at: now,
        notes: notes || `Template ${templateCount} grupo(s): ${selectedMuscles.join(", ")}`,
      }).select("id").single();
      if (error) {
        setSaveError("Não foi possível registrar. Tente novamente.");
        return;
      }

      const { error: checkinError } = await supabase.from("daily_checkins").upsert({
        patient_id: patientId,
        date: completionDate,
        trained: true,
        source: "app",
      }, { onConflict: "patient_id,date" });
      if (checkinError) {
        setSaveError("Treino registrado, mas o progresso não sincronizou. Atualize a página e tente novamente.");
        router.refresh();
        return;
      }

      if (photo && inserted?.id) {
        const form = new FormData();
        form.set("completion_id", inserted.id);
        form.set("category", photo.type.startsWith("video/") ? "exercise" : "workout");
        form.set("title", photo.type.startsWith("video/") ? "Vídeo de treino avulso" : "Foto de treino avulso");
        form.set("file", photo);
        const mediaRes = await fetch("/api/workout/media", { method: "POST", body: form });
        if (!mediaRes.ok) {
          setSaveError("Treino registrado, mas não foi possível enviar a mídia.");
          router.refresh();
          return;
        }
      }
      router.refresh();
      onDone(`Treino registrado em ${selectedDayLabel}. Progresso atualizado.`);
    });
  }

  return (
    <form onSubmit={save} className="mt-3 space-y-3 border-t border-[var(--color-border)] pt-3">
      <div>
        <label className="mb-2 block text-xs text-text-muted">Dia do treino</label>
        <div className="grid grid-cols-7 gap-1.5">
          {DAYS.map((day) => {
            const active = day.key === selectedDay;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedDay(day.key)}
                className={cn(
                  "min-h-9 rounded-xl border px-1 font-syne text-[10px] font-black transition-all",
                  active
                    ? "border-brand-primary bg-brand-primary text-on-primary"
                    : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:text-text-primary"
                )}
              >
                {day.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs text-text-muted">Template por modalidade</label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          {WORKOUT_KIND_TEMPLATES.map((template) => (
            <button
              key={template.title}
              type="button"
              onClick={() => selectKindTemplate(template)}
              className={cn(
                "rounded-2xl border px-3 py-2 text-left transition-all",
                title === template.title
                  ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                  : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:text-text-primary"
              )}
            >
              <span className="block font-syne text-[11px] font-black">{template.title}</span>
              <span className="mt-1 block text-[10px] leading-snug opacity-75">{template.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs text-text-muted">Modelo por agrupamento</label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          {SPLIT_TEMPLATES.map((template) => {
            const active = templateCount === template.count;
            return (
              <button
                key={template.count}
                type="button"
                onClick={() => selectTemplate(template.count)}
                className={cn(
                  "rounded-2xl border px-3 py-2 text-left transition-all",
                  active
                    ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                    : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:text-text-primary"
                )}
              >
                <span className="block font-syne text-[11px] font-black">{template.label}</span>
                <span className="mt-1 block text-[10px] leading-snug opacity-75">{template.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs text-text-muted">Grupos musculares</label>
        <div className="flex flex-wrap gap-2">
          {MUSCLE_GROUPS.map((group) => {
            const active = selectedMuscles.includes(group);
            const locked = !active && selectedMuscles.length >= templateCount;
            return (
              <button
                key={group}
                type="button"
                onClick={() => toggleMuscle(group)}
                disabled={locked}
                className={cn(
                  "rounded-full border px-3 py-1.5 font-syne text-[11px] font-bold transition-all disabled:opacity-35",
                  active
                    ? "border-brand-primary bg-brand-primary text-on-primary"
                    : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:text-text-primary"
                )}
              >
                {group}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-text-muted">Nome do treino</label>
        <input
          type="text"
          placeholder="Ex: Musculação, Corrida, Yoga..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary focus:border-white/20 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs text-text-muted">Duração estimada</label>
        <div className="mb-2 flex flex-wrap gap-2">
          {DURATION_OPTIONS.map((option) => {
            const active = duration === String(option);
            return (
              <button
                key={option}
                type="button"
                onClick={() => setDuration(String(option))}
                className={cn(
                  "rounded-full border px-3 py-1.5 font-syne text-[11px] font-bold transition-all",
                  active
                    ? "border-brand-primary bg-brand-primary text-on-primary"
                    : "border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:text-text-primary"
                )}
              >
                {option} min
              </button>
            );
          })}
        </div>
        <input
          type="number"
          min="10"
          max="180"
          placeholder="60"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary focus:border-white/20 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs text-text-muted">Observações</label>
        <textarea
          rows={2}
          placeholder="Como foi o treino?"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full resize-none rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary focus:border-white/20 focus:outline-none"
        />
      </div>

      <WorkoutPhotoInput value={photo} onChange={setPhoto} disabled={isPending} />

      {saveError && (
        <p className="rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          {saveError}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onDone()}
          className="flex-1 rounded-input border border-[var(--color-border)] py-2 text-xs text-text-muted"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="flex-1 rounded-input bg-brand-primary py-2 text-xs font-medium text-on-primary disabled:opacity-60"
        >
          {isPending ? "Salvando..." : "Registrar treino"}
        </button>
      </div>
    </form>
  );
}

function WeekSelector({
  selectedDay,
  todayKey,
  planByDay,
  onSelect,
}: {
  selectedDay: DayKey;
  todayKey: DayKey;
  planByDay: Map<DayKey, Plan>;
  onSelect: (day: DayKey) => void;
}) {
  return (
    <div className="rounded-cardLg border border-border-subtle bg-app-bg2 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="label-eyebrow">Agenda</p>
          <h2 className="mt-1 font-syne text-lg font-extrabold text-text-primary">Semana de treino</h2>
        </div>
        <CalendarDays size={18} className="text-brand-primary" />
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {DAYS.map(({ key, label }) => {
          const isToday = key === todayKey;
          const isSelected = key === selectedDay;
          const hasPlan = planByDay.has(key);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-label={`${label}${isToday ? " hoje" : ""}${hasPlan ? " com treino" : " sem treino"}`}
              className={cn(
                "relative flex min-h-[58px] flex-col items-center justify-center rounded-2xl border px-1 transition-all",
                isSelected
                  ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                  : "border-white/10 bg-white/[0.035] text-text-muted hover:border-white/20 hover:text-text-primary",
                isToday && "shadow-[0_0_24px_rgba(212,245,106,0.22)]"
              )}
            >
              {isToday && (
                <span className="absolute inset-0 rounded-2xl ring-1 ring-brand-primary/70" aria-hidden="true" />
              )}
              <span className="font-syne text-[11px] font-black tracking-[0.12em]">{label}</span>
              <span
                className={cn(
                  "mt-2 h-1.5 w-1.5 rounded-full",
                  hasPlan ? "bg-brand-primary" : "bg-white/12"
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FeaturedWorkoutCard({
  plan,
  patientId,
  completedToday,
  lastDone,
}: {
  plan: Plan;
  patientId: string;
  completedToday: boolean;
  lastDone: string | null;
}) {
  const exercises = plan.workout_plan_exercises;

  return (
    <article
      className={cn(
        "overflow-hidden rounded-[28px] border bg-[linear-gradient(145deg,rgba(212,245,106,0.10),rgba(255,255,255,0.035))]",
        completedToday ? "border-brand-primary/50" : "border-brand-primary/25"
      )}
    >
      <div className="relative p-5">
        <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-brand-primary/15 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 font-syne text-[10px] font-black uppercase tracking-[0.14em] text-brand-primary">
              <Dumbbell size={14} /> Treino em foco
            </p>
            <h3 className="mt-2 font-syne text-2xl font-extrabold leading-tight text-text-primary">
              {plan.title}
            </h3>
            <p className="mt-2 text-sm text-text-muted">
              {exercises.length} exercício{exercises.length !== 1 ? "s" : ""}
              {lastDone && (
                <> · último em {new Date(lastDone).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</>
              )}
            </p>
            {plan.description && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">{plan.description}</p>
            )}
          </div>
          {completedToday && (
            <span className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-3 font-syne text-[11px] font-bold text-brand-primary">
              <CheckCircle2 size={14} /> Concluído hoje
            </span>
          )}
        </div>

        <div className="relative z-10 mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
          <Link
            href={`/treino/${plan.id}/executar`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand-primary px-5 py-3 font-syne text-sm font-black text-on-primary transition hover:opacity-90"
            style={{ boxShadow: "0 0 28px rgba(212,245,106,0.24)" }}
          >
            <Play size={15} aria-hidden="true" />
            Executar treino
          </Link>
          <div className="flex min-h-12 items-center justify-center rounded-2xl border border-white/10 bg-black/20 px-3">
            <CompletionToggle
              itemId={plan.id}
              kind="workout"
              initialCompleted={completedToday}
              patientId={patientId}
              workoutTitle={plan.title}
              size="sm"
            />
          </div>
        </div>

        {completedToday && (
          <div className="relative z-10 mt-3">
            <WorkoutPhotoAttacher patientId={patientId} planId={plan.id} />
          </div>
        )}
      </div>

      <div className="border-t border-white/10 bg-black/20">
        {exercises.length > 0 ? (
          <div className="divide-y divide-white/10">
            {exercises.map((ex, index) => (
              <div key={ex.id} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 px-5 py-3">
                <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-xl bg-brand-primary/10 font-syne text-[10px] font-black text-brand-primary">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-syne text-sm font-bold text-text-primary">{ex.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-text-muted">
                    {ex.sets && <span>{ex.sets} séries</span>}
                    {ex.reps && <span>{ex.reps} reps</span>}
                    {ex.rest_seconds && (
                      <span className="inline-flex items-center gap-1">
                        <Clock size={10} />
                        {ex.rest_seconds}s
                      </span>
                    )}
                  </div>
                  {ex.notes && <p className="mt-1 text-xs italic text-text-muted/75">{ex.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-5 py-4 text-xs text-text-muted">Nenhum exercício cadastrado.</p>
        )}
      </div>
    </article>
  );
}

function RestDayCard({ selectedLabel }: { selectedLabel: string }) {
  return (
    <article className="rounded-[28px] border border-white/10 bg-app-bg2 p-5 text-center sm:p-8">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-teal/10 text-brand-teal sm:h-12 sm:w-12">
        <CheckCircle2 size={18} />
      </div>
      <h3 className="mt-3 font-syne text-xl font-extrabold text-text-primary sm:mt-4 sm:text-2xl">Descanso programado</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
        {selectedLabel} não tem treino prescrito. Use esse espaço para recuperação, mobilidade ou caminhada leve.
      </p>
      <Link
        href="/treino/historico"
        className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 font-syne text-xs font-bold text-text-primary transition hover:border-brand-primary/40 sm:mt-5 sm:min-h-11"
      >
        Ver histórico
        <ChevronRight size={14} />
      </Link>
    </article>
  );
}

function CompactWeekList({
  plans,
  selectedDay,
  onSelectDay,
}: {
  plans: Plan[];
  selectedDay: DayKey;
  onSelectDay: (day: DayKey) => void;
}) {
  const ordered = DAYS
    .map((day) => ({ ...day, plan: plans.find((plan) => plan.day_of_week === day.key) ?? null }))
    .filter((item) => item.key !== selectedDay);

  return (
    <div className="rounded-cardLg border border-border-subtle bg-app-bg2 p-4">
      <p className="font-syne text-sm font-bold text-text-primary">Outros dias da semana</p>
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
        {ordered.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelectDay(item.key)}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] px-3 py-3 text-left transition hover:border-brand-primary/30"
          >
            <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-xl bg-black/20 font-syne text-[11px] font-black text-brand-primary">
              {item.label}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-text-primary">
                {item.plan ? item.plan.title : "Descanso"}
              </span>
              <span className="block text-[10px] text-text-muted">
                {item.plan ? `${item.plan.workout_plan_exercises.length} exercícios` : "Sem treino prescrito"}
              </span>
            </span>
            <ChevronRight size={14} className="shrink-0 text-text-muted" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function WorkoutPlans({ patientId, plans, completions, completedPlanIdsToday }: Props) {
  const [showAvulso, setShowAvulso] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const todayKey = getTodayKey();
  const firstPlanDay = plans.find((plan) => isDayKey(plan.day_of_week))?.day_of_week as DayKey | undefined;
  const [selectedDay, setSelectedDay] = useState<DayKey>(todayKey ?? firstPlanDay ?? "seg");

  useEffect(() => {
    const createMode = searchParams?.get("create");
    if (createMode === "manual" || createMode === "starter") {
      setShowAvulso(true);
    }
  }, [searchParams]);

  const planByDay = useMemo(() => {
    const map = new Map<DayKey, Plan>();
    for (const plan of plans) {
      if (isDayKey(plan.day_of_week) && !map.has(plan.day_of_week)) {
        map.set(plan.day_of_week, plan);
      }
    }
    return map;
  }, [plans]);

  const lastByPlan = new Map<string, string>();
  for (const c of completions) {
    if (c.plan_id && !lastByPlan.has(c.plan_id)) {
      lastByPlan.set(c.plan_id, c.completed_at ?? "");
    }
  }

  const completedSet = new Set(completedPlanIdsToday ?? []);
  const weekStart = startOfWeek().getTime();
  const weeklyDone = Math.min(
    plans.length,
    completions.filter((c) => c.completed_at && new Date(c.completed_at).getTime() >= weekStart).length
  );
  const selectedPlan = planByDay.get(selectedDay) ?? null;
  const selectedLabel = DAYS.find((day) => day.key === selectedDay)?.label ?? selectedDay.toUpperCase();

  return (
    <div className="space-y-4 pb-24 lg:pb-0">
      <WeekSelector
        selectedDay={selectedDay}
        todayKey={todayKey}
        planByDay={planByDay}
        onSelect={setSelectedDay}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label-eyebrow">Treino selecionado</p>
          <h2 className="mt-1 font-syne text-xl font-extrabold text-text-primary">
            {selectedPlan ? selectedPlan.title : `${selectedLabel} · descanso`}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/treino/historico"
            className="inline-flex min-h-10 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 font-syne text-xs font-bold text-text-muted transition hover:text-text-primary"
          >
            <History size={13} />
            Histórico
          </Link>
          <button
            onClick={() => {
              setShowAvulso((open) => !open);
              setFeedback(null);
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-2xl border border-brand-primary/30 px-3 font-syne text-xs font-bold text-brand-primary transition hover:bg-brand-primary/10"
          >
            <Plus size={13} />
            Registrar treino
          </button>
        </div>
      </div>

      {feedback && (
        <p className="rounded-input border border-brand-primary/30 bg-brand-primary/10 px-3 py-2 text-xs font-semibold text-brand-primary">
          {feedback}
        </p>
      )}

      {plans.length > 0 && (
        <CompletionProgress done={weeklyDone} total={plans.length} label="treinos" accent="accent" />
      )}

      {showAvulso && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
          <p className="text-sm font-medium text-text-primary">Registrar treino avulso</p>
          <RegisterAvulsoForm
            patientId={patientId}
            initialDay={selectedDay}
            onDone={(message) => {
              setShowAvulso(false);
              if (message) setFeedback(message);
            }}
          />
        </div>
      )}

      {plans.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          eyebrow="Treino em preparação"
          title="Crie um treino pronto ou registre o seu"
          description="Você pode montar um treino manual por grupos musculares agora, testar um modelo do catálogo ou aguardar o especialista publicar sua rotina."
          action={{ label: "Criar meu treino", href: "/treino?create=manual", variant: "primary" }}
          secondaryAction={{ label: "Ver treinos prontos", href: "/catalogo/treinos" }}
        />
      ) : selectedPlan ? (
        <FeaturedWorkoutCard
          plan={selectedPlan}
          patientId={patientId}
          lastDone={lastByPlan.get(selectedPlan.id) ?? null}
          completedToday={completedSet.has(selectedPlan.id)}
        />
      ) : (
        <RestDayCard selectedLabel={selectedLabel} />
      )}

      {plans.length > 0 && (
        <CompactWeekList plans={plans} selectedDay={selectedDay} onSelectDay={setSelectedDay} />
      )}
    </div>
  );
}
