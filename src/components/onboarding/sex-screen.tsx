'use client';

import { useTranslations } from 'next-intl';
import { Info } from 'lucide-react';
import { ScreenShell } from './screen-shell';

export type Sex = 'M' | 'F';

interface Props {
  initial: Sex | null;
  onNext: (sex: Sex) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function SexScreen({ initial, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');

  return (
    <ScreenShell
      title={t('sex.title')}
      subtitle={t('sex.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
    >
      <div className="grid grid-cols-2 gap-3">
        {(['M', 'F'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onNext(s)}
            className={`py-8 rounded-cardLg border transition-all ${
              initial === s
                ? 'bg-brand-primary/10 border-brand-primary'
                : 'bg-app-bg2 border-border-subtle hover:border-white/20'
            }`}
          >
            <div className="text-3xl mb-2">{s === 'M' ? '♂' : '♀'}</div>
            <div className="text-base font-semibold text-text-primary">
              {s === 'M' ? t('sex.male') : t('sex.female')}
            </div>
          </button>
        ))}
      </div>

      <details className="mt-5 group rounded-card border border-border-subtle bg-app-bg2/60 open:bg-app-bg2">
        <summary className="cursor-pointer list-none flex items-center gap-2 px-4 py-3 text-text-muted hover:text-text-primary transition-colors body-sm">
          <Info size={14} />
          <span>{t('sex.tooltip_trigger')}</span>
        </summary>
        <div className="px-4 pb-4 pt-1">
          <p className="body-sm font-semibold text-text-primary mb-1.5">{t('sex.tooltip_title')}</p>
          <p className="body-sm text-text-muted leading-relaxed">{t('sex.tooltip_body')}</p>
        </div>
      </details>
    </ScreenShell>
  );
}
