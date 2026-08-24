import type { MeasurementSystem } from './config';
import { kgToLb, cmToFtIn, mlToFlOz } from './convert';

function nf(locale: string, opts?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, opts);
}

export function formatWeight(kg: number, system: MeasurementSystem, locale: string): string {
  if (system === 'imperial') {
    return `${nf(locale, { maximumFractionDigits: 0 }).format(Math.round(kgToLb(kg)))} lb`;
  }
  return `${nf(locale, { maximumFractionDigits: 1 }).format(kg)} kg`;
}

export function formatHeight(cm: number, system: MeasurementSystem, locale: string): string {
  if (system === 'imperial') {
    const { ft, inch } = cmToFtIn(cm);
    return `${ft}'${inch}"`;
  }
  const meters = cm / 100;
  return `${nf(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(meters)} m`;
}

export function formatVolume(ml: number, system: MeasurementSystem, locale: string): string {
  if (system === 'imperial') {
    return `${nf(locale, { maximumFractionDigits: 0 }).format(Math.round(mlToFlOz(ml)))} fl oz`;
  }
  if (ml >= 1000) {
    return `${nf(locale, { maximumFractionDigits: 1 }).format(ml / 1000)} L`;
  }
  return `${nf(locale, { maximumFractionDigits: 0 }).format(ml)} ml`;
}

/** Energia é kcal universal — sem conversão, só separadores localizados. */
export function formatEnergy(kcal: number, locale: string): string {
  return `${nf(locale, { maximumFractionDigits: 0 }).format(kcal)} kcal`;
}
