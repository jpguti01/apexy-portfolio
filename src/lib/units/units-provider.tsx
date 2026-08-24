'use client';

import { createContext, useContext, useState, useCallback } from 'react';
import { useLocale } from 'next-intl';
import type { MeasurementSystem } from './config';
import { formatWeight as fw, formatHeight as fh, formatVolume as fv, formatEnergy as fe } from './format';

type UnitsContextValue = {
  system: MeasurementSystem;
  setSystem: (s: MeasurementSystem) => void;
  formatWeight: (kg: number) => string;
  formatHeight: (cm: number) => string;
  formatVolume: (ml: number) => string;
  formatEnergy: (kcal: number) => string;
};

// Fallback métrico/pt-BR pra quando não há provider (testes isolados, edge SSR).
// O layout raiz SEMPRE provê o valor real — este default só evita crash em
// componentes renderizados fora da árvore com provider.
const FALLBACK: UnitsContextValue = {
  system: 'metric',
  setSystem: () => {},
  formatWeight: (kg) => fw(kg, 'metric', 'pt-BR'),
  formatHeight: (cm) => fh(cm, 'metric', 'pt-BR'),
  formatVolume: (ml) => fv(ml, 'metric', 'pt-BR'),
  formatEnergy: (kcal) => fe(kcal, 'pt-BR'),
};

const UnitsContext = createContext<UnitsContextValue>(FALLBACK);

export function UnitsProvider({
  initialSystem,
  children,
}: {
  initialSystem: MeasurementSystem;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const [system, setSystem] = useState<MeasurementSystem>(initialSystem);

  const formatWeight = useCallback((kg: number) => fw(kg, system, locale), [system, locale]);
  const formatHeight = useCallback((cm: number) => fh(cm, system, locale), [system, locale]);
  const formatVolume = useCallback((ml: number) => fv(ml, system, locale), [system, locale]);
  const formatEnergy = useCallback((kcal: number) => fe(kcal, locale), [locale]);

  return (
    <UnitsContext.Provider value={{ system, setSystem, formatWeight, formatHeight, formatVolume, formatEnergy }}>
      {children}
    </UnitsContext.Provider>
  );
}

export function useUnits(): UnitsContextValue {
  return useContext(UnitsContext);
}
