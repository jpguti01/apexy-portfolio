'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';
import { ScrollWheelPicker } from './scroll-wheel-picker';
import { useUnits } from '@/lib/units/units-provider';
import { ftInToCm } from '@/lib/units/convert';

interface Props {
  initial: string;
  onNext: (heightCm: number) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function HeightScreen({ initial, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  // `value` é SEMPRE cm canônico (o que vai pro banco). A picker exibe na unidade do sistema.
  const [value, setValue] = useState(Number(initial) || 170);

  const { system } = useUnits();
  const isImperial = system === 'imperial';
  // Imperial: a picker trabalha em polegadas totais e exibe como ft'in" via formatLabel.
  const pickerValue = isImperial ? Math.round(value / 2.54) : value;
  const pickerMin = isImperial ? 47 : 120; // ~120 cm
  const pickerMax = isImperial ? 91 : 230; // ~230 cm
  const formatLabel = isImperial
    ? (inch: number) => `${Math.floor(inch / 12)}'${inch % 12}"`
    : undefined;

  return (
    <ScreenShell
      title={t('height.title')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          type="button"
          onClick={() => onNext(value)}
          className="btn-primary"
        >
          {t('height.submit')}
        </button>
      }
    >
      <ScrollWheelPicker
        min={pickerMin}
        max={pickerMax}
        value={pickerValue}
        onChange={(shown) => setValue(isImperial ? Math.round(ftInToCm(0, shown)) : shown)}
        suffix={isImperial ? undefined : 'cm'}
        formatLabel={formatLabel}
        label={t('height.picker_label')}
      />
    </ScreenShell>
  );
}
