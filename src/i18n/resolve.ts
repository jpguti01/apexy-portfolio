import { defaultsForCountry } from '@/lib/geo/country';
import {
  detectFromAcceptLanguage,
  isValidLocale,
  type Locale,
  type LocaleSource,
} from './config';

export type ResolvedLocaleSource = LocaleSource | 'static';

export type LocalePreferenceResolution = {
  locale: Locale;
  source: ResolvedLocaleSource;
  persist: boolean;
};

type ResolveLocalePreferenceInput = {
  routeLocale?: Locale | null;
  forcedLocale?: Locale | null;
  cookieLocale?: string | null;
  cookieSource?: string | null;
  country?: string | null;
  acceptLanguage?: string | null;
};

export function resolveLocalePreference({
  routeLocale,
  forcedLocale,
  cookieLocale,
  cookieSource,
  country,
  acceptLanguage,
}: ResolveLocalePreferenceInput): LocalePreferenceResolution {
  if (routeLocale) {
    return {
      locale: routeLocale,
      source: 'route',
      persist: cookieLocale !== routeLocale || cookieSource !== 'route',
    };
  }

  if (forcedLocale) {
    return { locale: forcedLocale, source: 'static', persist: false };
  }

  if (isValidLocale(cookieLocale) && cookieSource === 'manual') {
    return { locale: cookieLocale, source: 'manual', persist: false };
  }

  const locale = country
    ? defaultsForCountry(country).locale
    : detectFromAcceptLanguage(acceptLanguage ?? null);

  return {
    locale,
    source: 'auto',
    persist: cookieLocale !== locale || cookieSource !== 'auto',
  };
}
