'use client';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import {
  Apple,
  Brain,
  Check,
  Dumbbell,
  Flame,
  Moon,
  Scale,
  ShieldPlus,
  Trophy,
  Venus,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { ScreenShell } from './screen-shell';
import { cn } from '@/lib/utils';
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge';
import {
  MAX_MOTIVATIONS,
  filterMotivationsForSex,
  type MotivationSlug,
} from '@/lib/onboarding/motivations';
import type { Sex } from './sex-screen';

interface Props {
  initial: MotivationSlug[];
  sex: Sex | null;
  onNext: (motivations: MotivationSlug[]) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

const MOTIVATION_ICON_META: Record<MotivationSlug, { icon: LucideIcon; tone: ApexyIconTone }> = {
  fat_loss: { icon: Flame, tone: 'orange' },
  muscle_gain: { icon: Dumbbell, tone: 'lime' },
  maintain_weight: { icon: Scale, tone: 'gold' },
  reduce_stress: { icon: Wind, tone: 'purple' },
  better_sleep: { icon: Moon, tone: 'lime' },
  sports_performance: { icon: Trophy, tone: 'gold' },
  injury_recovery: { icon: ShieldPlus, tone: 'red' },
  adopt_healthy_diet: { icon: Apple, tone: 'lime' },
  womens_health: { icon: Venus, tone: 'purple' },
  mental_health: { icon: Brain, tone: 'purple' },
};

export function MotivationsScreen({ initial, sex, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  const [selected, setSelected] = useState<MotivationSlug[]>(initial);
  const [shakeKey, setShakeKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    []
  );

  const options = filterMotivationsForSex(sex);

  function toggle(slug: MotivationSlug) {
    setSelected((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= MAX_MOTIVATIONS) {
        setShakeKey((k) => k + 1);
        setToast(t('motivations.cap_toast'));
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setToast(null), 2500);
        return prev;
      }
      return [...prev, slug];
    });
  }

  return (
    <ScreenShell
      title={t('motivations.title')}
      subtitle={t('motivations.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          onClick={() => selected.length > 0 && onNext(selected)}
          disabled={selected.length === 0}
          className="w-full py-4 rounded-cardLg bg-brand-primary text-on-primary font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('motivations.submit')}
        </button>
      }
    >
      <motion.div
        key={shakeKey}
        animate={shakeKey > 0 ? { x: [0, -8, 8, -6, 6, 0] } : {}}
        transition={{ duration: 0.35 }}
        className="space-y-2"
        role="group"
        aria-label={t('motivations.title')}
      >
        {options.map((opt) => {
          const active = selected.includes(opt.slug);
          const meta = MOTIVATION_ICON_META[opt.slug];
          return (
            <button
              key={opt.slug}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(opt.slug)}
              className={cn(
                'w-full flex items-center gap-3 p-3.5 rounded-card border transition-all text-left',
                active
                  ? 'bg-brand-primary/10 border-brand-primary'
                  : 'bg-app-bg2 border-border-subtle hover:border-white/20'
              )}
            >
              <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="md" active={active} />
              <span className="flex-1 body font-semibold text-text-primary">
                {t(`motivations.options.${opt.slug}`)}
              </span>
              <span
                className={cn(
                  'w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 text-[12px] font-bold',
                  active
                    ? 'bg-brand-primary border-brand-primary text-on-primary'
                    : 'border-border-subtle text-transparent'
                )}
              >
                {active && <Check className="size-3" />}
              </span>
            </button>
          );
        })}
      </motion.div>

      <p className="body-sm text-text-muted mt-4 text-center">
        {t('motivations.selected_status', {
          count: selected.length,
          max: MAX_MOTIVATIONS,
        })}
      </p>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-app-bg2 border border-border-subtle rounded-cardLg px-4 py-2.5 shadow-lg z-50 body-sm text-text-primary"
        >
          {toast}
        </div>
      )}
    </ScreenShell>
  );
}
