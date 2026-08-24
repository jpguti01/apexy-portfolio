'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Building2, Dumbbell, Home, Minus, Plus } from 'lucide-react';
import { ScreenShell } from './screen-shell';
import { cn } from '@/lib/utils';
import type { StarterLevel, TrainingEnvironment } from '@/lib/starter-plan/levels';

interface StarterProfileValue {
  starter_training_level: StarterLevel;
  starter_nutrition_level: StarterLevel;
  training_days_per_week: number;
  training_environment: TrainingEnvironment;
}

interface Props {
  initial: StarterProfileValue;
  onNext: (value: StarterProfileValue) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

const LEVELS: StarterLevel[] = [1, 2, 3, 4, 5];
const ENVIRONMENTS: Array<{ value: TrainingEnvironment; icon: typeof Home }> = [
  { value: 'bodyweight', icon: Home },
  { value: 'home_basic', icon: Dumbbell },
  { value: 'gym', icon: Building2 },
];

function LevelSelector(props: {
  label: string;
  value: StarterLevel;
  onChange: (level: StarterLevel) => void;
  translationPrefix: 'training' | 'nutrition';
}) {
  const t = useTranslations('onboarding');
  return (
    <section>
      <p className="label-eyebrow mb-3">{props.label}</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-5" role="radiogroup" aria-label={props.label}>
        {LEVELS.map((level) => {
          const active = props.value === level;
          return (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => props.onChange(level)}
              className={cn(
                'min-h-[92px] rounded-card border p-3 text-left transition-colors',
                active
                  ? 'border-brand-primary bg-brand-primary/10 text-text-primary'
                  : 'border-border-subtle bg-app-bg2 text-text-muted hover:border-white/25 hover:text-text-primary',
              )}
            >
              <span className="numeric text-xs font-bold text-brand-primary">{level}</span>
              <span className="mt-1 block text-sm font-semibold leading-tight">
                {t(`starter_profile.${props.translationPrefix}.level_${level}.name`)}
              </span>
              <span className="mt-1 block text-xs leading-snug text-text-muted">
                {t(`starter_profile.${props.translationPrefix}.level_${level}.description`)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function StarterProfileScreen({ initial, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  const [value, setValue] = useState(initial);

  return (
    <ScreenShell
      title={t('starter_profile.title')}
      subtitle={t('starter_profile.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      size="wide"
      footer={
        <button type="button" className="btn-primary" onClick={() => onNext(value)}>
          {t('starter_profile.submit')}
        </button>
      }
    >
      <div className="space-y-7">
        <LevelSelector
          label={t('starter_profile.training_label')}
          value={value.starter_training_level}
          onChange={(starter_training_level) => setValue((current) => ({ ...current, starter_training_level }))}
          translationPrefix="training"
        />

        <LevelSelector
          label={t('starter_profile.nutrition_label')}
          value={value.starter_nutrition_level}
          onChange={(starter_nutrition_level) => setValue((current) => ({ ...current, starter_nutrition_level }))}
          translationPrefix="nutrition"
        />

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-card border border-border-subtle bg-app-bg2/70 p-4">
            <p className="label-eyebrow mb-3">{t('starter_profile.days_label')}</p>
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                aria-label={t('starter_profile.days_decrease')}
                className="icon-btn"
                disabled={value.training_days_per_week <= 2}
                onClick={() => setValue((current) => ({
                  ...current,
                  training_days_per_week: Math.max(2, current.training_days_per_week - 1),
                }))}
              >
                <Minus size={18} />
              </button>
              <div className="text-center">
                <div className="numeric text-4xl font-bold text-text-primary">{value.training_days_per_week}</div>
                <div className="text-xs text-text-muted">{t('starter_profile.days_suffix')}</div>
              </div>
              <button
                type="button"
                aria-label={t('starter_profile.days_increase')}
                className="icon-btn"
                disabled={value.training_days_per_week >= 5}
                onClick={() => setValue((current) => ({
                  ...current,
                  training_days_per_week: Math.min(5, current.training_days_per_week + 1),
                }))}
              >
                <Plus size={18} />
              </button>
            </div>
          </section>

          <section className="rounded-card border border-border-subtle bg-app-bg2/70 p-4">
            <p className="label-eyebrow mb-3">{t('starter_profile.environment_label')}</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup">
              {ENVIRONMENTS.map(({ value: environment, icon: Icon }) => {
                const active = value.training_environment === environment;
                return (
                  <button
                    key={environment}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setValue((current) => ({ ...current, training_environment: environment }))}
                    className={cn(
                      'flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-card border p-2 text-center text-xs font-semibold transition-colors',
                      active
                        ? 'border-brand-primary bg-brand-primary/10 text-text-primary'
                        : 'border-border-subtle bg-black/15 text-text-muted hover:border-white/25',
                    )}
                  >
                    <Icon size={19} className={active ? 'text-brand-primary' : undefined} />
                    {t(`starter_profile.environments.${environment}`)}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </ScreenShell>
  );
}

export type { StarterProfileValue };
