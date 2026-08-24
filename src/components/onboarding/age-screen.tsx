'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Info } from 'lucide-react';
import { ScreenShell } from './screen-shell';
import { ScrollWheelPicker } from './scroll-wheel-picker';

interface Props {
  initialBirthDate: string;
  onNext: (birthDate: string) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

function ageFromDate(iso: string): number {
  if (!iso) return 25;
  const years = (Date.now() - new Date(iso).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return Math.round(years);
}

function dateFromAge(age: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  return d.toISOString().slice(0, 10);
}

export function AgeScreen({ initialBirthDate, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  const [age, setAge] = useState(ageFromDate(initialBirthDate));

  return (
    <ScreenShell
      title={t('age.title')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          type="button"
          onClick={() => onNext(dateFromAge(age))}
          className="btn-primary"
        >
          {t('age.submit')}
        </button>
      }
    >
      <ScrollWheelPicker
        min={13}
        max={90}
        value={age}
        onChange={setAge}
        suffix={t('age.suffix')}
        label={t('age.picker_label')}
      />

      <details className="mt-5 group rounded-card border border-border-subtle bg-app-bg2/60 open:bg-app-bg2">
        <summary className="cursor-pointer list-none flex items-center gap-2 px-4 py-3 text-text-muted hover:text-text-primary transition-colors body-sm">
          <Info size={14} />
          <span>{t('age.tooltip_trigger')}</span>
        </summary>
        <div className="px-4 pb-4 pt-1">
          <p className="body-sm font-semibold text-text-primary mb-1.5">{t('age.tooltip_title')}</p>
          <p className="body-sm text-text-muted leading-relaxed">{t('age.tooltip_body')}</p>
        </div>
      </details>
    </ScreenShell>
  );
}
