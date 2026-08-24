import type { Locale } from '@/i18n/config';
import { countryToSystem } from '@/lib/units/detect';
import type { MeasurementSystem } from '@/lib/units/config';

export const COUNTRY_COOKIE = 'apex.country';

export function normalizeCountry(value: string | null | undefined): string | null {
  if (!value) return null;
  const country = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(country) ? country : null;
}

export function readCountryFromHeaders(h: Headers): string | null {
  return normalizeCountry(h.get('x-vercel-ip-country'));
}

type CountryDefaults = { locale: Locale; currency: string; system: MeasurementSystem };

const EXPLICIT: Record<string, CountryDefaults> = {
  BR: { locale: 'pt-BR', currency: 'BRL', system: 'metric' },
  US: { locale: 'en', currency: 'USD', system: 'imperial' },
  MX: { locale: 'es', currency: 'MXN', system: 'metric' },
  AR: { locale: 'es', currency: 'ARS', system: 'metric' },
  CO: { locale: 'es', currency: 'COP', system: 'metric' },
  CL: { locale: 'es', currency: 'CLP', system: 'metric' },
  ES: { locale: 'es', currency: 'EUR', system: 'metric' },
  FR: { locale: 'fr', currency: 'EUR', system: 'metric' },
  DE: { locale: 'de', currency: 'EUR', system: 'metric' },
  AT: { locale: 'de', currency: 'EUR', system: 'metric' },
  CH: { locale: 'de', currency: 'CHF', system: 'metric' },
  CN: { locale: 'zh-CN', currency: 'CNY', system: 'metric' },
};

const NO_GEO_FALLBACK: CountryDefaults = { locale: 'pt-BR', currency: 'BRL', system: 'metric' };
const GLOBAL_FALLBACK: CountryDefaults = { locale: 'en', currency: 'USD', system: 'metric' };

export function defaultsForCountry(country: string | null | undefined): CountryDefaults {
  if (!country) return NO_GEO_FALLBACK;
  const explicit = EXPLICIT[country.toUpperCase()];
  if (explicit) return explicit;
  // País detectado sem mapeamento explícito: inglês/USD mantém a experiência global utilizável.
  return { ...GLOBAL_FALLBACK, system: countryToSystem(country) };
}
