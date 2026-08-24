'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';

interface Props {
  initial: string;
  onNext: (nickname: string) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function NicknameScreen({ initial, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  const [value, setValue] = useState(initial);

  return (
    <ScreenShell
      title={t('nickname.title')}
      subtitle={t('nickname.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onNext(value.trim())}
            className="py-4 rounded-cardLg bg-brand-primary text-on-primary font-semibold"
          >
            {t('nickname.submit')}
          </button>
          <button
            type="button"
            onClick={() => onNext('')}
            className="py-3 text-text-muted text-sm underline hover:no-underline"
          >
            {t('nickname.skip')}
          </button>
        </div>
      }
    >
      <input
        type="text"
        maxLength={30}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t('nickname.placeholder')}
        autoFocus
        className="w-full bg-app-bg2 border border-border-subtle rounded-input px-4 py-3 text-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-accent"
      />
    </ScreenShell>
  );
}
