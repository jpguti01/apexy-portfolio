'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';
import { cn } from '@/lib/utils';
import { Armchair, Footprints, Bike, Dumbbell, Trophy } from 'lucide-react';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'intense' | 'athlete';

const OPTIONS: { value: ActivityLevel; icon: React.ReactNode }[] = [
  { value: 'sedentary', icon: <Armchair size={20} /> },
  { value: 'light', icon: <Footprints size={20} /> },
  { value: 'moderate', icon: <Bike size={20} /> },
  { value: 'intense', icon: <Dumbbell size={20} /> },
  { value: 'athlete', icon: <Trophy size={20} /> },
];

interface Props {
  initial: ActivityLevel | null;
  onNext: (value: ActivityLevel) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function ActivityScreen({ initial, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  const [selected, setSelected] = useState<ActivityLevel | null>(initial);

  return (
    <ScreenShell
      title={t('activity.title')}
      subtitle={t('activity.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          onClick={() => selected && onNext(selected)}
          disabled={!selected}
          className="w-full py-4 rounded-cardLg bg-brand-primary text-on-primary font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('activity.submit')}
        </button>
      }
    >
      <div className="space-y-2" role="radiogroup">
        {OPTIONS.map((opt) => {
          const active = selected === opt.value;
          return (
            <button
              key={opt.value}
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(opt.value)}
              className={cn(
                'w-full flex items-center gap-3 p-3.5 rounded-card border transition-all text-left',
                active
                  ? 'bg-brand-primary/10 border-brand-primary'
                  : 'bg-app-bg2 border-border-subtle hover:border-white/20'
              )}
            >
              <span
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
                  active ? 'bg-brand-primary/20 text-brand-primary' : 'bg-white/5 text-text-muted'
                )}
              >
                {opt.icon}
              </span>
              <div className="flex-1">
                <p className="body font-semibold text-text-primary">{t(`activity.options.${opt.value}.label`)}</p>
                <p className="body-sm text-text-muted">{t(`activity.options.${opt.value}.context`)}</p>
              </div>
            </button>
          );
        })}
      </div>
    </ScreenShell>
  );
}
