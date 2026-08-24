'use client';

import { useMemo, useState } from 'react';
import { Minus, Plus, Sparkles, TriangleAlert } from 'lucide-react';
import { ScreenShell } from './screen-shell';
import { WeightPredictionChart } from './weight-prediction-chart';
import {
  classifyPace,
  estimateDailyCalories,
  recommendGoalPlan,
  type Goal,
  type MetabolicProfile,
  type PaceLevel,
} from '@/lib/onboarding/weight-prediction';
import { cn } from '@/lib/utils';

interface Props {
  currentWeightKg: number;
  goal: Goal;
  initialTargetWeight: number | null;
  initialTargetDate: string | null;
  metabolicProfile?: MetabolicProfile;
  onNext: (targetWeightKg: number, targetDate: string) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

type Unit = 'kg' | 'lb';

const KG_TO_LB = 2.2046226218;
const PACE_CONTENT: Record<PaceLevel, { title: string; detail: string; tone: string }> = {
  maintenance: {
    title: 'Estabilidade inteligente',
    detail: 'O peso pode oscilar enquanto composição corporal e desempenho evoluem.',
    tone: 'border-brand-primary/25 bg-brand-primary/[0.08] text-brand-primary',
  },
  sustainable: {
    title: 'Ritmo sustentável',
    detail: 'Uma progressão gradual, com mais espaço para adesão e preservação de massa magra.',
    tone: 'border-brand-primary/25 bg-brand-primary/[0.08] text-brand-primary',
  },
  accelerated: {
    title: 'Ritmo acelerado',
    detail: 'Viável em alguns contextos, mas pede monitoramento mais próximo e ajustes frequentes.',
    tone: 'border-amber-400/25 bg-amber-400/[0.08] text-amber-300',
  },
  aggressive: {
    title: 'Ritmo agressivo',
    detail: 'O prazo ou a direção da meta precisa de revisão antes de orientar dieta e treino.',
    tone: 'border-red-400/25 bg-red-400/[0.08] text-red-300',
  },
};

const GOAL_LABELS: Record<Goal, string> = {
  lose_fat: 'Perder gordura',
  gain_muscle: 'Ganhar massa',
  maintain: 'Manter peso',
  recomp: 'Recomposição corporal',
};

function addWeeks(weeks: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + weeks * 7);
  return date;
}

function weeksFromDate(iso: string | null, fallback: number): number {
  if (!iso) return fallback;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return fallback;
  const diffMs = parsed.getTime() - Date.now();
  return Math.min(52, Math.max(4, Math.round(diffMs / (7 * 24 * 60 * 60 * 1000))));
}

function toDisplay(valueKg: number, unit: Unit): number {
  return unit === 'lb' ? valueKg * KG_TO_LB : valueKg;
}

function toKg(value: number, unit: Unit): number {
  return unit === 'lb' ? value / KG_TO_LB : value;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function TargetScreen({
  currentWeightKg,
  goal,
  initialTargetWeight,
  initialTargetDate,
  metabolicProfile,
  onNext,
  onBack,
  stepIndex,
  totalSteps,
}: Props) {
  const recommendation = useMemo(
    () => recommendGoalPlan(currentWeightKg, goal),
    [currentWeightKg, goal]
  );
  const [target, setTarget] = useState(
    initialTargetWeight ?? recommendation.targetWeightKg
  );
  const [weeks, setWeeks] = useState(
    weeksFromDate(initialTargetDate, recommendation.weeks)
  );
  const [unit, setUnit] = useState<Unit>('kg');
  const targetDate = useMemo(() => addWeeks(weeks), [weeks]);
  const pace = classifyPace(currentWeightKg, target, weeks, goal);
  const paceContent = PACE_CONTENT[pace];
  const weeklyDelta = (target - currentWeightKg) / weeks;
  const estimatedKcal = estimateDailyCalories(
    currentWeightKg,
    target,
    weeks,
    metabolicProfile
  );
  const targetMin = Math.max(30, currentWeightKg * (goal === 'lose_fat' ? 0.7 : 0.9));
  const targetMax = Math.min(250, currentWeightKg * (goal === 'gain_muscle' ? 1.2 : 1.1));
  const displayStep = unit === 'kg' ? 0.5 : 1;
  const displayTarget = toDisplay(target, unit);

  function updateDisplayTarget(value: number) {
    const nextKg = clamp(toKg(value, unit), targetMin, targetMax);
    setTarget(Math.round(nextKg * 10) / 10);
  }

  function useRecommendation() {
    setTarget(recommendation.targetWeightKg);
    setWeeks(recommendation.weeks);
  }

  return (
    <ScreenShell
      title="Qual é a sua meta?"
      subtitle="A Apexy sugere um ponto de partida realista. Ajuste peso e prazo para ver a projeção em tempo real."
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      size="wide"
      footer={
        <button
          type="button"
          onClick={() => onNext(target, targetDate.toISOString().slice(0, 10))}
          className="btn-primary"
        >
          Continuar para o plano
        </button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-y border-border-subtle py-3">
        <div>
          <p className="text-[10px] font-semibold uppercase text-text-muted">Objetivo definido</p>
          <p className="mt-1 text-sm font-semibold text-text-primary">{GOAL_LABELS[goal]}</p>
        </div>
        <button
          type="button"
          onClick={useRecommendation}
          className="inline-flex min-h-10 items-center gap-2 rounded-card border border-brand-primary/30 bg-brand-primary/[0.08] px-3 text-sm font-semibold text-brand-primary transition hover:bg-brand-primary/[0.14]"
        >
          <Sparkles size={16} aria-hidden />
          Usar recomendação da Apexy
        </button>
      </div>

      <div className="border border-border-subtle bg-app-bg2/60 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.24)] md:p-5 lg:grid lg:grid-cols-[minmax(300px,0.9fr)_minmax(0,1.35fr)] lg:gap-6">
        <section>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="label-eyebrow mb-1">Ajustes da meta</p>
              <p className="text-xs text-text-muted">Peso atual: {toDisplay(currentWeightKg, unit).toFixed(1)} {unit}</p>
            </div>
            <div className="flex rounded-card border border-border-subtle bg-black/20 p-1" aria-label="Unidade de peso">
              {(['kg', 'lb'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={unit === option}
                  onClick={() => setUnit(option)}
                  className={cn(
                    'min-h-8 min-w-11 rounded-[4px] px-2 text-xs font-semibold transition',
                    unit === option
                      ? 'bg-brand-primary text-on-primary'
                      : 'text-text-muted hover:text-text-primary'
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <GoalControl
            label="Peso alvo"
            value={displayTarget}
            suffix={unit}
            min={toDisplay(targetMin, unit)}
            max={toDisplay(targetMax, unit)}
            step={displayStep}
            onChange={updateDisplayTarget}
          />

          <div className="my-5 border-t border-border-subtle" />

          <GoalControl
            label="Prazo desejado"
            value={weeks}
            suffix="semanas"
            min={4}
            max={52}
            step={1}
            onChange={(value) => setWeeks(Math.round(clamp(value, 4, 52)))}
          />

          <div className={cn('mt-5 border p-3', paceContent.tone)}>
            <div className="flex items-start gap-3">
              {pace === 'aggressive'
                ? <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
                : <Sparkles size={18} className="mt-0.5 shrink-0" aria-hidden />}
              <div>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <p className="text-sm font-bold">{paceContent.title}</p>
                  <span className="text-xs font-semibold">
                    {weeklyDelta > 0 ? '+' : ''}{weeklyDelta.toFixed(2)} kg/sem
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-text-muted">{paceContent.detail}</p>
              </div>
            </div>
          </div>

          <div className="mt-3 border-l-2 border-brand-primary bg-brand-primary/[0.05] px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase text-brand-primary">Estimativa nutricional inicial</p>
            <p className="mt-1 text-sm text-text-primary">
              {estimatedKcal
                ? `Cerca de ${estimatedKcal.toLocaleString('pt-BR')} kcal/dia`
                : 'Será calculada após completar seus dados metabólicos'}
            </p>
            <p className="mt-1 text-xs leading-5 text-text-muted">
              A estimativa não substitui avaliação clínica e será ajustada pela resposta do seu corpo.
            </p>
          </div>
        </section>

        <WeightPredictionChart
          currentWeightKg={currentWeightKg}
          targetWeightKg={target}
          targetDate={targetDate}
          goal={goal}
          pace={pace}
          unit={unit}
        />
      </div>
    </ScreenShell>
  );
}

interface GoalControlProps {
  label: string;
  value: number;
  suffix: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

function GoalControl({
  label,
  value,
  suffix,
  min,
  max,
  step,
  onChange,
}: GoalControlProps) {
  const displayed = step < 1 ? value.toFixed(1) : Math.round(value).toString();

  return (
    <div>
      <label className="text-[10px] font-semibold uppercase text-text-muted">{label}</label>
      <div className="mt-2 grid grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-2">
        <button
          type="button"
          title={`Diminuir ${label.toLowerCase()}`}
          aria-label={`Diminuir ${label.toLowerCase()}`}
          onClick={() => onChange(value - step)}
          disabled={value <= min}
          className="flex h-10 w-10 items-center justify-center rounded-card border border-border-subtle text-text-primary transition hover:border-brand-primary/50 hover:text-brand-primary disabled:opacity-35"
        >
          <Minus size={17} aria-hidden />
        </button>
        <div className="flex h-12 min-w-0 items-center justify-center border border-border-subtle bg-black/20 px-2 focus-within:border-brand-primary/60">
          <input
            aria-label={label}
            type="number"
            min={min}
            max={max}
            step={step}
            value={displayed}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isFinite(next)) onChange(next);
            }}
            className="numeric min-w-0 max-w-24 border-0 bg-transparent p-0 text-right text-2xl font-bold text-text-primary outline-none focus:ring-0"
          />
          <span className="ml-1 text-sm font-semibold text-text-muted">{suffix}</span>
        </div>
        <button
          type="button"
          title={`Aumentar ${label.toLowerCase()}`}
          aria-label={`Aumentar ${label.toLowerCase()}`}
          onClick={() => onChange(value + step)}
          disabled={value >= max}
          className="flex h-10 w-10 items-center justify-center rounded-card border border-border-subtle text-text-primary transition hover:border-brand-primary/50 hover:text-brand-primary disabled:opacity-35"
        >
          <Plus size={17} aria-hidden />
        </button>
      </div>
      <input
        aria-label={`${label} pelo controle deslizante`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-3 h-1.5 w-full cursor-pointer accent-brand-primary"
      />
      <div className="mt-1.5 flex justify-between gap-3 text-[10px] text-text-muted">
        <span>{min.toFixed(step < 1 ? 1 : 0)} {suffix}</span>
        <span>{max.toFixed(step < 1 ? 1 : 0)} {suffix}</span>
      </div>
    </div>
  );
}
