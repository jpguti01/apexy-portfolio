"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import {
  CheckCircle2,
  ChevronRight,
  Cloud,
  Dumbbell,
  HeartPulse,
  Layers3,
  Play,
  Timer,
  Trophy,
} from "lucide-react";
import type { WorkoutHeroPlan, WorkoutHeroState } from "@/lib/hoje/types";
import { cn } from "@/lib/utils";

interface Props {
  state: WorkoutHeroState;
  todayLabel: string;
}

type MetricKey = "intensity" | "focus" | "recovery";
type WorkoutVariant = "cardio" | "lower" | "upper" | "default";

type WorkoutProfile = {
  variant: WorkoutVariant;
  intensityPct: number;
  focusPct: number;
  recoveryPct: number;
};

type LocalProfile = {
  mode: string;
  tags: string[];
  metrics: Array<{
    key: MetricKey;
    label: string;
    pct: number;
    color: string;
    description: string;
  }>;
};

type WorkoutCopy = {
  today: string;
  restTitle: string;
  restMode: string;
  restBody: string;
  seeWeek: string;
  completed: string;
  workoutOfDay: string;
  volume: string;
  seeSummary: string;
  execute: string;
  exercises: string;
  duration: string;
  avgSets: string;
  selected: string;
};

const METRIC_COLORS: Record<MetricKey, string> = {
  intensity: "#f2c35b",
  focus: "#d4f56a",
  recovery: "#a78bfa",
};

export function WorkoutHeroCard({ state, todayLabel }: Props) {
  const locale = useLocale();
  const copy = useMemo(() => getWorkoutCopy(locale), [locale]);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("intensity");
  const [selectedTag, setSelectedTag] = useState(0);

  if (state.kind === "rest") {
    return (
      <article className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_70%_10%,rgba(212,245,106,0.14),transparent_42%),linear-gradient(145deg,rgba(255,255,255,0.08),rgba(255,255,255,0.025))] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.36)]">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-text-muted">
          {copy.today} · {todayLabel}
        </p>
        <h2 className="mt-2 font-syne text-[28px] font-extrabold leading-tight text-text-primary">{copy.restTitle}</h2>
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 p-4">
          <Cloud size={28} className="text-brand-primary" aria-hidden="true" />
          <div>
            <p className="font-syne text-base font-bold text-text-primary">{copy.restMode}</p>
            <p className="text-sm text-text-muted">{copy.restBody}</p>
          </div>
        </div>
        <Link
          href="/meu-plano"
          className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[18px] border border-brand-primary/30 bg-brand-primary/10 text-sm font-bold text-brand-primary"
        >
          {copy.seeWeek} <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </article>
    );
  }

  if (state.kind === "completed") {
    const { plan, completion } = state;
    const baseProfile = getWorkoutProfile(plan);
    const profile = localizeProfile(
      { ...baseProfile, intensityPct: 100, focusPct: 100, recoveryPct: 100 },
      locale,
    );
    const selected = profile.metrics.find((metric) => metric.key === selectedMetric) ?? profile.metrics[0];

    return (
      <WorkoutFrame tone="success">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-primary">{copy.completed}</p>
            <h2 className="mt-2 font-syne text-[28px] font-extrabold leading-tight text-text-primary">{cleanWorkoutTitle(plan)}</h2>
          </div>
          <CheckCircle2 size={30} className="shrink-0 text-brand-primary" aria-hidden="true" />
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,0.9fr)_148px] items-center gap-3">
          <MetricStack
            copy={copy}
            exerciseCount={plan.exerciseCount}
            estimatedMinutes={completion.duration_min ?? plan.estimatedMinutes}
            setsAvg={plan.defaultSetsAvg}
          />
          <WorkoutRings profile={profile} selected={selectedMetric} completed />
        </div>

        <MetricSelector metrics={profile.metrics} selected={selectedMetric} onSelect={setSelectedMetric} />
        <MetricInsight copy={copy} metric={selected} />

        <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
          <p className="text-[11px] uppercase tracking-[0.12em] text-text-muted">{copy.volume}</p>
          <p className="mt-1 font-syne text-xl font-extrabold text-text-primary">
            {completion.total_volume_kg.toLocaleString(locale)} kg
          </p>
        </div>

        <Link
          href={`/treino/historico/${completion.id}`}
          className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[18px] border border-brand-primary/30 bg-brand-primary/10 text-sm font-bold text-brand-primary"
        >
          {copy.seeSummary} <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </WorkoutFrame>
    );
  }

  const plan = state.plan;
  const baseProfile = getWorkoutProfile(plan);
  const profile = localizeProfile(baseProfile, locale);
  const selected = profile.metrics.find((metric) => metric.key === selectedMetric) ?? profile.metrics[0];

  return (
    <WorkoutFrame>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-text-muted">{copy.workoutOfDay}</p>
      <h2 className="mt-2 line-clamp-2 font-syne text-[29px] font-extrabold leading-[1.06] tracking-normal text-text-primary">
        {cleanWorkoutTitle(plan)}
      </h2>

      <div className="mt-5 grid grid-cols-[minmax(0,0.9fr)_148px] items-center gap-3">
        <MetricStack
          copy={copy}
          exerciseCount={plan.exerciseCount}
          estimatedMinutes={plan.estimatedMinutes}
          setsAvg={plan.defaultSetsAvg}
        />
        <WorkoutRings profile={profile} selected={selectedMetric} />
      </div>

      <MetricSelector metrics={profile.metrics} selected={selectedMetric} onSelect={setSelectedMetric} />
      <MetricInsight copy={copy} metric={selected} />

      <div className="mt-5">
        <p className="mb-2 flex items-center gap-2 font-syne text-xl font-extrabold text-text-primary">
          <Trophy size={20} className="text-brand-primary" aria-hidden="true" />
          {profile.mode}
        </p>
        <div className="flex flex-wrap gap-2">
          {profile.tags.map((tag, index) => (
            <button
              key={tag}
              type="button"
              aria-pressed={selectedTag === index}
              onClick={() => setSelectedTag(index)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                selectedTag === index
                  ? "border-brand-primary/45 bg-brand-primary/15 text-brand-primary"
                  : "border-white/10 bg-white/[0.07] text-text-primary",
              )}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <Link
        href={`/treino/${plan.id}/executar`}
        className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-[18px] bg-[linear-gradient(135deg,#d4f56a,#9cc84a)] text-base font-extrabold text-black shadow-[0_0_34px_rgba(212,245,106,0.38)]"
      >
        <Play size={16} aria-hidden="true" />
        {copy.execute}
        <ChevronRight size={17} aria-hidden="true" />
      </Link>
    </WorkoutFrame>
  );
}

function WorkoutFrame({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "success";
}) {
  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-[28px] border p-5 shadow-[0_24px_80px_rgba(0,0,0,0.38)]",
        tone === "success"
          ? "border-brand-primary/40 bg-[radial-gradient(circle_at_78%_10%,rgba(212,245,106,0.24),transparent_38%),linear-gradient(145deg,rgba(15,36,32,0.96),rgba(9,10,13,0.94))]"
          : "border-brand-primary/30 bg-[radial-gradient(circle_at_82%_12%,rgba(212,245,106,0.20),transparent_38%),radial-gradient(circle_at_12%_88%,rgba(168,85,247,0.16),transparent_42%),linear-gradient(145deg,rgba(14,24,30,0.96),rgba(9,10,13,0.94))]",
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.10),transparent_32%,rgba(255,255,255,0.03)_62%,transparent)]" />
      <div className="relative z-10">{children}</div>
    </article>
  );
}

function MetricStack({
  copy,
  exerciseCount,
  estimatedMinutes,
  setsAvg,
}: {
  copy: WorkoutCopy;
  exerciseCount: number;
  estimatedMinutes: number;
  setsAvg: number;
}) {
  const items = [
    { icon: Dumbbell, value: String(exerciseCount), label: copy.exercises },
    { icon: Timer, value: `~${estimatedMinutes} min`, label: copy.duration },
    { icon: Layers3, value: String(setsAvg), label: copy.avgSets },
  ];
  return (
    <div className="space-y-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="flex items-center gap-3">
            <Icon size={25} className="shrink-0 text-white/40" aria-hidden="true" />
            <div>
              <p className="font-syne text-[24px] font-extrabold leading-none text-text-primary">{item.value}</p>
              <p className="mt-1 text-sm leading-none text-text-muted">{item.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WorkoutRings({
  profile,
  selected,
  completed = false,
}: {
  profile: LocalProfile;
  selected: MetricKey;
  completed?: boolean;
}) {
  return (
    <div className="relative mx-auto h-[148px] w-[148px]" aria-label="Perfil visual do treino">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
        <Ring radius={63} pct={profile.metrics[0].pct} color={profile.metrics[0].color} active={selected === "intensity"} />
        <Ring radius={50} pct={profile.metrics[1].pct} color={profile.metrics[1].color} active={selected === "focus"} />
        <Ring radius={37} pct={profile.metrics[2].pct} color={profile.metrics[2].color} active={selected === "recovery"} />
      </svg>
      <div className="absolute inset-[43px] grid place-items-center rounded-full border border-white/10 bg-black/35 shadow-[inset_0_0_24px_rgba(0,0,0,0.7)]">
        <div className="flex items-center gap-2 text-brand-primary">
          {completed ? <CheckCircle2 size={22} /> : <Dumbbell size={22} />}
          <HeartPulse size={22} className="text-brand-primary" />
        </div>
      </div>
    </div>
  );
}

function Ring({ radius, pct, color, active }: { radius: number; pct: number; color: string; active: boolean }) {
  const circumference = 2 * Math.PI * radius;
  return (
    <>
      <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="9" />
      <circle
        cx="80"
        cy="80"
        r={radius}
        fill="none"
        stroke={color}
        strokeLinecap="round"
        strokeWidth={active ? "11" : "8"}
        strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
        strokeDashoffset={circumference * 0.08}
        opacity={active ? 1 : 0.55}
        className={active ? "drop-shadow-[0_0_10px_rgba(255,255,255,0.32)]" : undefined}
      />
    </>
  );
}

function MetricSelector({
  metrics,
  selected,
  onSelect,
}: {
  metrics: LocalProfile["metrics"];
  selected: MetricKey;
  onSelect: (metric: MetricKey) => void;
}) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {metrics.map((metric) => (
        <button
          key={metric.key}
          type="button"
          aria-pressed={selected === metric.key}
          onClick={() => onSelect(metric.key)}
          className={cn(
            "min-h-[58px] rounded-2xl border px-2 py-2 text-left transition-colors",
            selected === metric.key
              ? "border-white/25 bg-white/[0.11]"
              : "border-white/10 bg-black/20",
          )}
        >
          <span className="block text-[9px] font-bold uppercase leading-tight text-text-primary">{metric.label}</span>
          <span className="mt-1 flex items-center gap-1.5 text-[11px] text-text-muted">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: metric.color }} />
            {metric.pct}%
          </span>
        </button>
      ))}
    </div>
  );
}

function MetricInsight({ copy, metric }: { copy: WorkoutCopy; metric: LocalProfile["metrics"][number] }) {
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">{copy.selected}</p>
      <p className="mt-1 font-syne text-sm font-bold text-text-primary">
        {metric.label} · {metric.pct}%
      </p>
      <p className="mt-1 text-xs leading-relaxed text-text-muted">{metric.description}</p>
    </div>
  );
}

function cleanWorkoutTitle(plan: WorkoutHeroPlan) {
  return plan.title.trim() || "Treino de hoje";
}

function getWorkoutProfile(plan: WorkoutHeroPlan): WorkoutProfile {
  const raw = `${plan.title} ${plan.description ?? ""}`.toLowerCase();

  if (raw.includes("cardio") || raw.includes("recupera")) {
    return { variant: "cardio", intensityPct: 70, focusPct: 60, recoveryPct: 40 };
  }

  if (raw.includes("inferior") || raw.includes("perna") || raw.includes("glute")) {
    return { variant: "lower", intensityPct: 82, focusPct: 76, recoveryPct: 32 };
  }

  if (raw.includes("superior") || raw.includes("upper") || raw.includes("peito") || raw.includes("ombro")) {
    return { variant: "upper", intensityPct: 78, focusPct: 72, recoveryPct: 36 };
  }

  return { variant: "default", intensityPct: 74, focusPct: 68, recoveryPct: 38 };
}

function localizeProfile(profile: WorkoutProfile, locale: string): LocalProfile {
  const pt = isPortuguese(locale);
  const byVariant: Record<WorkoutVariant, Omit<LocalProfile, "metrics"> & {
    intensity: string;
    focus: string;
    recovery: string;
    intensityDescription: string;
    focusDescription: string;
    recoveryDescription: string;
  }> = pt ? {
    cardio: {
      mode: "Impacto",
      tags: ["Baixo impacto", "Recuperação muscular", "Foco aeróbico"],
      intensity: "Intensidade moderada",
      focus: "Foco cardio",
      recovery: "Recuperação",
      intensityDescription: "Carga cardiovascular controlada para manter ritmo sem exagerar.",
      focusDescription: "Sessão voltada a condicionamento e saúde cardiorrespiratória.",
      recoveryDescription: "Mantém movimento sem drenar recuperação muscular.",
    },
    lower: {
      mode: "Força",
      tags: ["Membros inferiores", "Carga estável", "Técnica limpa"],
      intensity: "Carga controlada",
      focus: "Pernas",
      recovery: "Recuperação",
      intensityDescription: "Treino forte, com foco em manter carga e execução limpa.",
      focusDescription: "Ênfase nos grupos inferiores do treino do dia.",
      recoveryDescription: "Demanda recuperação pós-treino mais alta.",
    },
    upper: {
      mode: "Performance",
      tags: ["Parte superior", "Tensão mecânica", "Progressão"],
      intensity: "Força",
      focus: "Foco superior",
      recovery: "Recuperação",
      intensityDescription: "Mantém intensidade suficiente para preservar carga no corte.",
      focusDescription: "Ênfase em peito, costas, ombros e braços conforme o plano.",
      recoveryDescription: "Volume moderado, com recuperação acompanhada pelo app.",
    },
    default: {
      mode: "Performance",
      tags: ["Treino guiado", "Execução limpa", "Ritmo consistente"],
      intensity: "Intensidade",
      focus: "Foco",
      recovery: "Recuperação",
      intensityDescription: "Estimativa de esforço para orientar o treino de hoje.",
      focusDescription: "Mostra o foco predominante do treino selecionado.",
      recoveryDescription: "Indica o quanto o treino pede atenção à recuperação.",
    },
  } : {
    cardio: {
      mode: "Impact",
      tags: ["Low-impact", "Muscle recovery", "Aerobic focus"],
      intensity: "Moderate intensity",
      focus: "Cardio focus",
      recovery: "Recovery",
      intensityDescription: "Controlled cardiovascular load to keep pace without overdoing it.",
      focusDescription: "Session focused on conditioning and cardiorespiratory health.",
      recoveryDescription: "Keeps you moving without draining muscle recovery.",
    },
    lower: {
      mode: "Strength",
      tags: ["Lower body", "Stable load", "Clean technique"],
      intensity: "Controlled load",
      focus: "Leg focus",
      recovery: "Recovery",
      intensityDescription: "Strong session focused on preserving load and clean execution.",
      focusDescription: "Emphasis on lower-body muscle groups for today.",
      recoveryDescription: "Higher post-workout recovery demand.",
    },
    upper: {
      mode: "Performance",
      tags: ["Upper body", "Mechanical tension", "Progression"],
      intensity: "Strength",
      focus: "Upper focus",
      recovery: "Recovery",
      intensityDescription: "Enough intensity to preserve load during a cutting phase.",
      focusDescription: "Emphasis on chest, back, shoulders and arms according to the plan.",
      recoveryDescription: "Moderate volume with recovery tracked by the app.",
    },
    default: {
      mode: "Performance",
      tags: ["Guided workout", "Clean execution", "Consistent pace"],
      intensity: "Intensity",
      focus: "Focus",
      recovery: "Recovery",
      intensityDescription: "Estimated effort to guide today's workout.",
      focusDescription: "Shows the main focus of the selected workout.",
      recoveryDescription: "Indicates how much attention recovery needs after this session.",
    },
  };

  const labels = byVariant[profile.variant];
  return {
    mode: labels.mode,
    tags: labels.tags,
    metrics: [
      {
        key: "intensity",
        label: labels.intensity,
        pct: profile.intensityPct,
        color: METRIC_COLORS.intensity,
        description: labels.intensityDescription,
      },
      {
        key: "focus",
        label: labels.focus,
        pct: profile.focusPct,
        color: METRIC_COLORS.focus,
        description: labels.focusDescription,
      },
      {
        key: "recovery",
        label: labels.recovery,
        pct: profile.recoveryPct,
        color: METRIC_COLORS.recovery,
        description: labels.recoveryDescription,
      },
    ],
  };
}

function getWorkoutCopy(locale: string): WorkoutCopy {
  if (!isPortuguese(locale)) {
    return {
      today: "Today",
      restTitle: "Recovery day",
      restMode: "Active recovery",
      restBody: "Sleep, water and mobility count today.",
      seeWeek: "See week",
      completed: "Workout complete",
      workoutOfDay: "Today's workout",
      volume: "Logged volume",
      seeSummary: "See summary",
      execute: "Start workout",
      exercises: "Exercises",
      duration: "Duration",
      avgSets: "Avg. sets",
      selected: "Selected vector",
    };
  }

  return {
    today: "Hoje",
    restTitle: "Dia de recuperação",
    restMode: "Recovery ativo",
    restBody: "Sono, água e mobilidade contam hoje.",
    seeWeek: "Ver semana",
    completed: "Treino concluído",
    workoutOfDay: "Treino de hoje",
    volume: "Volume registrado",
    seeSummary: "Ver resumo",
    execute: "Executar treino",
    exercises: "Exercícios",
    duration: "Duração",
    avgSets: "Séries méd.",
    selected: "Vetor selecionado",
  };
}

function isPortuguese(locale: string) {
  return locale.toLowerCase().startsWith("pt");
}
