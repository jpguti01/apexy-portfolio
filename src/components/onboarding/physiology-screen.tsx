'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  Dna,
  Flame,
  Info,
  Mars,
  Minus,
  Plus,
  Ruler,
  Scale,
  ShieldCheck,
  Venus,
} from 'lucide-react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ScreenShell } from './screen-shell';
import {
  calculatePhysiology,
  defaultBirthDate,
  type BiologicalSex,
} from '@/lib/onboarding/physiology';
import { cmToFtIn, kgToLb, lbToKg } from '@/lib/units/convert';
import { useUnits } from '@/lib/units/units-provider';
import { cn } from '@/lib/utils';

interface PhysiologyData {
  sex: BiologicalSex;
  birthDate: string;
  heightCm: number;
  weightKg: number;
}

interface Props {
  initial: {
    sex: BiologicalSex | null;
    birthDate: string;
    heightCm: string;
    weightKg: string;
  };
  onNext: (data: PhysiologyData) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

type UnitSystem = 'metric' | 'imperial';

function isoDateYearsAgo(years: number): string {
  const today = new Date();
  const date = new Date(today.getFullYear() - years, today.getMonth(), today.getDate());
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function PhysiologyScreen({
  initial,
  onNext,
  onBack,
  stepIndex,
  totalSteps,
}: Props) {
  const { system: preferredSystem } = useUnits();
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(preferredSystem);
  const [sex, setSex] = useState<BiologicalSex | null>(initial.sex);
  const [birthDate, setBirthDate] = useState(initial.birthDate || defaultBirthDate());
  const [heightCm, setHeightCm] = useState(Number(initial.heightCm) || 170);
  const [weightKg, setWeightKg] = useState(Number(initial.weightKg) || 70);
  const [hormoneContext, setHormoneContext] = useState(false);

  const snapshot = useMemo(
    () => calculatePhysiology({ sex, birthDate, heightCm, weightKg }),
    [sex, birthDate, heightCm, weightKg]
  );
  const isMetric = unitSystem === 'metric';
  const heightValue = isMetric ? heightCm : heightCm / 2.54;
  const weightValue = isMetric ? weightKg : kgToLb(weightKg);
  const imperialHeight = cmToFtIn(heightCm);
  const canContinue =
    sex !== null &&
    snapshot.age !== null &&
    snapshot.age >= 13 &&
    snapshot.age <= 90 &&
    snapshot.bmrKcal !== null;

  return (
    <ScreenShell
      title="Vamos calcular seu perfil fisiológico"
      subtitle="Esses dados calibram sua estimativa energética e tornam as próximas metas mais realistas."
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      size="wide"
    >
      <div className="mx-auto w-full max-w-5xl border border-border-subtle bg-app-bg2/60 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.28)] md:p-6 lg:grid lg:grid-cols-[minmax(0,1.12fr)_minmax(310px,0.88fr)] lg:gap-7">
        <section aria-labelledby="physiology-inputs-title">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p id="physiology-inputs-title" className="label-eyebrow mb-1">
                Dados fisiológicos
              </p>
              <p className="text-xs text-text-muted">Você poderá atualizar tudo depois.</p>
            </div>
            <div
              className="flex rounded-card border border-border-subtle bg-black/20 p-1"
              aria-label="Sistema de unidades"
            >
              {(['metric', 'imperial'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={unitSystem === option}
                  onClick={() => setUnitSystem(option)}
                  className={cn(
                    'min-h-8 rounded-[4px] px-3 text-xs font-semibold transition',
                    unitSystem === option
                      ? 'bg-brand-primary text-on-primary'
                      : 'text-text-muted hover:text-text-primary'
                  )}
                >
                  {option === 'metric' ? 'cm / kg' : 'ft / lb'}
                </button>
              ))}
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-[10px] font-semibold uppercase text-text-muted">
              Sexo biológico para o cálculo
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              {([
                { value: 'M' as const, label: 'Masculino', Icon: Mars },
                { value: 'F' as const, label: 'Feminino', Icon: Venus },
              ]).map(({ value, label, Icon }) => {
                const selected = sex === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSex(value)}
                    className={cn(
                      'relative flex min-h-20 items-center gap-3 rounded-card border px-4 text-left transition',
                      selected
                        ? 'border-brand-primary bg-brand-primary/[0.09] shadow-[0_0_28px_rgba(212,245,106,0.08)]'
                        : 'border-border-subtle bg-white/[0.025] hover:border-brand-primary/35'
                    )}
                  >
                    <span className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                      selected
                        ? 'bg-brand-primary text-on-primary'
                        : 'bg-white/[0.05] text-text-muted'
                    )}>
                      <Icon size={20} aria-hidden />
                    </span>
                    <span className="text-sm font-semibold text-text-primary">{label}</span>
                    {selected && (
                      <span className="absolute right-2.5 top-2.5 text-brand-primary">
                        <Check size={15} aria-hidden />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="my-5 border-t border-border-subtle" />

          <div className="grid gap-4 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <label className="block">
              <span className="text-[10px] font-semibold uppercase text-text-muted">
                Data de nascimento
              </span>
              <input
                type="date"
                value={birthDate}
                min={isoDateYearsAgo(90)}
                max={isoDateYearsAgo(13)}
                onChange={(event) => setBirthDate(event.target.value)}
                className="mt-2 h-11 w-full rounded-card border-border-subtle bg-black/20 px-3 text-sm text-text-primary focus:border-brand-primary focus:ring-brand-primary"
              />
              <span className="mt-1.5 block text-xs text-text-muted">
                {snapshot.age !== null ? `${snapshot.age} anos` : 'Informe uma data válida'}
              </span>
            </label>

            <PrecisionControl
              icon={Ruler}
              label="Altura"
              value={heightValue}
              min={isMetric ? 120 : 47}
              max={isMetric ? 230 : 91}
              step={isMetric ? 1 : 0.5}
              suffix={isMetric ? 'cm' : 'in'}
              helper={isMetric ? undefined : `${imperialHeight.ft}'${imperialHeight.inch}"`}
              onChange={(value) => setHeightCm(
                Math.round((isMetric ? value : value * 2.54) * 10) / 10
              )}
            />
          </div>

          <div className="mt-5">
            <PrecisionControl
              icon={Scale}
              label="Peso atual"
              value={weightValue}
              min={isMetric ? 30 : 66}
              max={isMetric ? 250 : 551}
              step={isMetric ? 0.5 : 1}
              suffix={isMetric ? 'kg' : 'lb'}
              onChange={(value) => setWeightKg(
                Math.round((isMetric ? value : lbToKg(value)) * 10) / 10
              )}
            />
          </div>

          <details className="group mt-5 border-t border-border-subtle pt-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm text-text-muted transition hover:text-text-primary">
              <span className="flex items-center gap-2">
                <Dna size={16} aria-hidden />
                Contexto hormonal opcional
              </span>
              <ChevronDown size={16} className="transition group-open:rotate-180" aria-hidden />
            </summary>
            <label className="mt-2 flex cursor-pointer items-start gap-3 border-l-2 border-brand-primary/50 bg-brand-primary/[0.04] p-3">
              <input
                type="checkbox"
                checked={hormoneContext}
                onChange={(event) => setHormoneContext(event.target.checked)}
                className="mt-0.5 rounded border-border-subtle bg-black/30 text-brand-primary focus:ring-brand-primary"
              />
              <span>
                <span className="block text-sm font-semibold text-text-primary">
                  Faço terapia hormonal com acompanhamento
                </span>
                <span className="mt-1 block text-xs leading-5 text-text-muted">
                  Esta prévia não aplica um fator automático. A composição corporal e a evolução
                  real serão usadas para individualizar o plano com segurança.
                </span>
              </span>
            </label>
          </details>
        </section>

        <MetabolicPanel
          bmrKcal={snapshot.bmrKcal}
          bmi={snapshot.bmi}
          bmiLabel={snapshot.bmiLabel}
          bmiPosition={snapshot.bmiPosition}
          hormoneContext={hormoneContext}
          canContinue={canContinue}
          onContinue={() => {
            if (!sex || !canContinue) return;
            onNext({ sex, birthDate, heightCm: Math.round(heightCm), weightKg });
          }}
        />
      </div>
    </ScreenShell>
  );
}

interface PrecisionControlProps {
  icon: typeof Ruler;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  helper?: string;
  onChange: (value: number) => void;
}

function PrecisionControl({
  icon: Icon,
  label,
  value,
  min,
  max,
  step,
  suffix,
  helper,
  onChange,
}: PrecisionControlProps) {
  const clampedValue = Math.min(max, Math.max(min, value));
  const displayed = step < 1 ? clampedValue.toFixed(1) : Math.round(clampedValue).toString();

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-text-muted">
          <Icon size={13} aria-hidden />
          {label}
        </span>
        {helper && <span className="text-xs font-semibold text-brand-primary">{helper}</span>}
      </div>
      <div className="mt-2 grid grid-cols-[38px_minmax(0,1fr)_38px] items-center gap-2">
        <button
          type="button"
          aria-label={`Diminuir ${label.toLowerCase()}`}
          title={`Diminuir ${label.toLowerCase()}`}
          onClick={() => onChange(clampedValue - step)}
          disabled={clampedValue <= min}
          className="flex h-10 w-[38px] items-center justify-center rounded-card border border-border-subtle text-text-primary transition hover:border-brand-primary/50 hover:text-brand-primary disabled:opacity-35"
        >
          <Minus size={16} aria-hidden />
        </button>
        <div className="flex h-11 min-w-0 items-center justify-center border border-border-subtle bg-black/20 px-2 focus-within:border-brand-primary/60">
          <input
            type="number"
            aria-label={label}
            value={displayed}
            min={min}
            max={max}
            step={step}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
            }}
            className="numeric min-w-0 max-w-20 border-0 bg-transparent p-0 text-right text-xl font-bold text-text-primary outline-none focus:ring-0"
          />
          <span className="ml-1 text-xs font-semibold text-text-muted">{suffix}</span>
        </div>
        <button
          type="button"
          aria-label={`Aumentar ${label.toLowerCase()}`}
          title={`Aumentar ${label.toLowerCase()}`}
          onClick={() => onChange(clampedValue + step)}
          disabled={clampedValue >= max}
          className="flex h-10 w-[38px] items-center justify-center rounded-card border border-border-subtle text-text-primary transition hover:border-brand-primary/50 hover:text-brand-primary disabled:opacity-35"
        >
          <Plus size={16} aria-hidden />
        </button>
      </div>
      <input
        type="range"
        aria-label={`${label} pelo controle deslizante`}
        min={min}
        max={max}
        step={step}
        value={clampedValue}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2.5 h-1.5 w-full cursor-pointer accent-brand-primary"
      />
    </div>
  );
}

interface MetabolicPanelProps {
  bmrKcal: number | null;
  bmi: number | null;
  bmiLabel: string;
  bmiPosition: number;
  hormoneContext: boolean;
  canContinue: boolean;
  onContinue: () => void;
}

function MetabolicPanel({
  bmrKcal,
  bmi,
  bmiLabel,
  bmiPosition,
  hormoneContext,
  canContinue,
  onContinue,
}: MetabolicPanelProps) {
  return (
    <aside className="mt-6 border-t border-border-subtle pt-5 lg:sticky lg:top-6 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
      <p className="label-eyebrow flex items-center gap-2 text-brand-primary">
        <Activity size={14} aria-hidden />
        Apexy Bio Engine
      </p>
      <h2 className="mt-2 text-xl font-bold text-text-primary">Seu perfil calculado</h2>

      <div className="mt-5 border-y border-border-subtle py-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
            <Flame size={19} aria-hidden />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase text-text-muted">
              Taxa metabólica basal
            </p>
            <p className="numeric mt-1 text-3xl font-bold text-text-primary">
              {bmrKcal !== null ? <AnimatedNumber value={bmrKcal} /> : '—'}
              {bmrKcal !== null && <span className="ml-1 text-sm text-text-muted">kcal/dia</span>}
            </p>
            <p className="mt-1 text-xs leading-5 text-text-muted">
              Energia estimada para manter funções vitais em repouso.
            </p>
          </div>
        </div>
      </div>

      <div className="py-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase text-text-muted">IMC estimado</p>
            <p className="numeric mt-1 text-2xl font-bold text-text-primary">
              {bmi !== null ? bmi.toFixed(1) : '—'}
            </p>
          </div>
          <span className="text-right text-xs font-semibold text-brand-primary">{bmiLabel}</span>
        </div>
        <div className="relative mt-4">
          <div className="grid h-2 grid-cols-[14fr_26fr_20fr_40fr] overflow-hidden rounded-full">
            <span className="bg-sky-400/65" />
            <span className="bg-brand-primary/80" />
            <span className="bg-amber-400/75" />
            <span className="bg-red-400/70" />
          </div>
          <motion.span
            className="absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]"
            animate={{ left: `${bmiPosition}%` }}
            transition={{ type: 'spring', stiffness: 240, damping: 28 }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[9px] text-text-muted">
          <span>15</span>
          <span>18,5</span>
          <span>25</span>
          <span>30</span>
          <span>40+</span>
        </div>
        <p className="mt-3 text-xs leading-5 text-text-muted">
          O IMC é uma referência de triagem e não mede composição corporal individual.
        </p>
      </div>

      <div className="border-l-2 border-brand-primary bg-brand-primary/[0.045] p-3">
        <p className="flex items-center gap-2 text-xs font-bold text-text-primary">
          <Info size={15} className="text-brand-primary" aria-hidden />
          Por que pedimos isso?
        </p>
        <p className="mt-2 text-xs leading-5 text-text-muted">
          Usamos Mifflin-St Jeor para uma estimativa inicial. Peso, altura, idade e
          acompanhamento real ajudam a evitar metas calóricas inadequadas.
        </p>
        {hormoneContext && (
          <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-brand-primary">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden />
            A prévia mantém a equação padrão. Após o cadastro, o Centro Hormonal permite
            acompanhamento consentido e individualizado.
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={!canContinue}
        onClick={onContinue}
        className="btn-primary mt-5"
      >
        Continuar
      </button>
      {!canContinue && (
        <p className="mt-2 text-center text-xs text-text-muted">
          Selecione o sexo biológico e confira os dados para continuar.
        </p>
      )}
    </aside>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const motionValue = useMotionValue(value);
  const spring = useSpring(motionValue, { stiffness: 180, damping: 26 });
  const rounded = useTransform(spring, (latest) => Math.round(latest).toLocaleString('pt-BR'));

  useEffect(() => {
    motionValue.set(value);
  }, [motionValue, value]);

  return <motion.span>{rounded}</motion.span>;
}
