import { IMPERIAL_COUNTRIES, type MeasurementSystem } from './config';

export function countryToSystem(country: string | null | undefined): MeasurementSystem {
  if (!country) return 'metric';
  return IMPERIAL_COUNTRIES.has(country.toUpperCase()) ? 'imperial' : 'metric';
}
