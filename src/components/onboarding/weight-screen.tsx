'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';
import { ScrollWheelPicker } from './scroll-wheel-picker';
import { calculateBmi, bmiMessage } from '@/lib/onboarding/bmi';
import { useUnits } from '@/lib/units/units-provider';
import { kgToLb, lbToKg } from '@/lib/units/convert';

interface Props {
  initialWeight: string;
  heightCm: number;
  onNext: (weightKg: number) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function WeightScreen({ initialWeight, heightCm, onNext, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  // `value` é SEMPRE kg canônico (o que vai pro banco). A picker exibe na unidade do sistema.
  const [value, setValue] = useState(Number(initialWeight) || 70);
  const bmi = useMemo(() => calculateBmi(value, heightCm), [value, heightCm]);

  const { system } = useUnits();
  const isImperial = system === 'imperial';
  const pickerValue = isImperial ? Math.round(kgToLb(value)) : value;
  const pickerMin = isImperial ? 66 : 30; // ~30 kg
  const pickerMax = isImperial ? 550 : 250; // ~250 kg
  const pickerStep = isImperial ? 1 : 0.5;
  const pickerSuffix = isImperial ? 'lb' : 'kg';

  return (
    <ScreenShell
      title={t('weight.title')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          type="button"
          onClick={() => onNext(value)}
          className="btn-primary"
        >
          {t('weight.submit')}
        </button>
      }
    >
      <ScrollWheelPicker
        min={pickerMin}
        max={pickerMax}
        step={pickerStep}
        value={pickerValue}
        onChange={(shown) => setValue(isImperial ? lbToKg(shown) : shown)}
        suffix={pickerSuffix}
        label={t('weight.picker_label')}
      />
      {bmi !== null && (
        <motion.div
          key={bmi}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 overflow-hidden rounded-cardLg border border-brand-primary/20 bg-gradient-to-br from-white/[0.055] to-brand-primary/[0.055] p-px shadow-[0_18px_46px_rgba(0,0,0,0.22)]"
        >
          <div className="rounded-[19px] bg-app-bg2/90 px-4 py-4 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">{t('weight.bmi_label')}</div>
            <div className="mt-1 text-3xl font-bold text-text-primary numeric">{bmi}</div>
            <div className="mt-1 text-sm text-text-muted">{bmiMessage(bmi)}</div>
          </div>
        </motion.div>
      )}
    </ScreenShell>
  );
}
