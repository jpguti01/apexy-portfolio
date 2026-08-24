'use client';

import { useState } from 'react';
import { ScreenShell } from './screen-shell';
import {
  BodyFocusSelector,
  type FocusPriorities,
  type Region,
} from './body-focus-selector';

interface Props {
  initial: Region[];
  initialPriorities?: FocusPriorities;
  safetyRestrictions?: string[];
  onNext: (regions: Region[], priorities: FocusPriorities) => void;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function BodyFocusScreen({
  initial,
  initialPriorities = {},
  safetyRestrictions = [],
  onNext,
  onBack,
  stepIndex,
  totalSteps,
}: Props) {
  const [value, setValue] = useState<Region[]>(initial);
  const [priorities, setPriorities] = useState<FocusPriorities>(initialPriorities);

  function handleChange(regions: Region[], nextPriorities: FocusPriorities) {
    setValue(regions);
    setPriorities(nextPriorities);
  }

  return (
    <ScreenShell
      title="Onde vamos focar no seu treino?"
      subtitle="Escolha os músculos alvo, uma divisão rápida e a prioridade de cada grupo."
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      size="wide"
    >
      <BodyFocusSelector
        value={value}
        priorities={priorities}
        safetyRestrictions={safetyRestrictions}
        onChange={handleChange}
        onContinue={() => onNext(value, priorities)}
      />
    </ScreenShell>
  );
}
