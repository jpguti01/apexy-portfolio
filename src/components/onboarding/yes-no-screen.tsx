'use client';

import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';
import { ReadinessHero } from './readiness-hero';

interface Props {
  title: string;
  subtitle?: string;
  onYes: () => void;
  onNo: () => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function YesNoScreen({ title, subtitle, onYes, onNo, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  return (
    <ScreenShell
      title={title}
      subtitle={subtitle}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onNo}
            className="py-4 rounded-cardLg bg-app-bg2 border border-border-subtle text-text-primary font-semibold hover:bg-[var(--material-control)] transition-colors"
          >
            {t('yes_no.no')}
          </button>
          <button
            type="button"
            onClick={onYes}
            className="py-4 rounded-cardLg bg-brand-primary text-on-primary font-semibold hover:opacity-90 transition-opacity"
          >
            {t('yes_no.yes')}
          </button>
        </div>
      }
    >
      <div className="flex-1 flex items-center justify-center py-6">
        <ReadinessHero />
      </div>
    </ScreenShell>
  );
}
