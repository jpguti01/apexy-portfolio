'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';
import { TrendingDown, TrendingUp, Minus, Shuffle, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';

export type NutritionGoal = 'cutting' | 'bulking' | 'maintenance' | 'recomposition' | 'food_reeducation';

const OPTIONS: { value: NutritionGoal; icon: React.ReactNode }[] = [
  { value: 'cutting', icon: <TrendingDown size={20} /> },
  { value: 'bulking', icon: <TrendingUp size={20} /> },
  { value: 'maintenance', icon: <Minus size={20} /> },
  { value: 'recomposition', icon: <Shuffle size={20} /> },
  { value: 'food_reeducation', icon: <Utensils size={20} /> },
];

interface Props {
  initialGoal: NutritionGoal | null;
  initialMotivation: string;
  onNext: (data: { nutrition_goal: NutritionGoal; goal: string }) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function GoalScreen({ initialGoal, initialMotivation, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  const [selected, setSelected] = useState<NutritionGoal | null>(initialGoal);
  const [motivation, setMotivation] = useState(initialMotivation);

  return (
    <ScreenShell
      title={t('goal.title')}
      subtitle={t('goal.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          onClick={() => selected && onNext({ nutrition_goal: selected, goal: motivation })}
          disabled={!selected}
          className="w-full py-4 rounded-cardLg bg-brand-primary text-on-primary font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('goal.submit')}
        </button>
      }
    >
      <div className="space-y-3" role="radiogroup">
        {OPTIONS.map((opt) => {
          const active = selected === opt.value;
          return (
            <button
              key={opt.value}
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(opt.value)}
              className={cn(
                'w-full flex items-start gap-3 p-4 rounded-card border transition-all text-left',
                active ? 'bg-brand-primary/10 border-brand-primary' : 'bg-app-bg2 border-border-subtle hover:border-white/20'
              )}
            >
              <span
                className={cn(
                  'flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center',
                  active ? 'bg-brand-primary/20 text-brand-primary' : 'bg-[var(--material-control)] text-text-muted'
                )}
              >
                {opt.icon}
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="body font-semibold text-text-primary">{t(`goal.options.${opt.value}.label`)}</p>
                  <span
                    className={cn(
                      'text-[10px] uppercase tracking-[0.12em] font-semibold px-1.5 py-0.5 rounded',
                      active ? 'bg-brand-primary/20 text-brand-primary' : 'bg-[var(--material-active)] text-text-muted'
                    )}
                  >
                    {t(`goal.options.${opt.value}.tagline`)}
                  </span>
                </div>
                <p className="body-sm text-text-muted mt-1">{t(`goal.options.${opt.value}.description`)}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <label className="label-eyebrow mb-2 block">{t('goal.motivation_label')}</label>
        <textarea
          placeholder={t('goal.motivation_placeholder')}
          value={motivation}
          onChange={(e) => setMotivation(e.target.value.slice(0, 200))}
          className="field-shell w-full resize-none text-text-primary placeholder:text-text-muted bg-transparent outline-none"
          rows={2}
        />
        <p className="text-[10px] text-text-faint text-right mt-1">{motivation.length}/200</p>
      </div>
    </ScreenShell>
  );
}
