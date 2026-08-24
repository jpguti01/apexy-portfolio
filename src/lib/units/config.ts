export const MEASUREMENT_SYSTEMS = ['metric', 'imperial'] as const;
export type MeasurementSystem = typeof MEASUREMENT_SYSTEMS[number];
export const DEFAULT_SYSTEM: MeasurementSystem = 'metric';
export const UNITS_COOKIE = 'apex.units';

/** Países que usam imperial no dia a dia pra peso/altura.
 *  UK é tratado como métrico em V1 (ver spec §4.1). */
export const IMPERIAL_COUNTRIES = new Set(['US', 'LR', 'MM']);

export function isValidSystem(v: unknown): v is MeasurementSystem {
  return typeof v === 'string' && (MEASUREMENT_SYSTEMS as readonly string[]).includes(v);
}
