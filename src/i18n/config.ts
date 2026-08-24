export const SUPPORTED_LOCALES = ['pt-BR', 'en', 'es', 'fr', 'de', 'zh-CN'] as const;
export type Locale = typeof SUPPORTED_LOCALES[number];
export const DEFAULT_LOCALE: Locale = 'pt-BR';
export const LOCALE_COOKIE = 'apex.locale';
export const LOCALE_SOURCE_COOKIE = 'apex.locale.source';
export const ROUTE_LOCALE_HEADER = 'x-apex-route-locale';
export const LOCALE_SOURCES = ['auto', 'manual', 'route'] as const;
export type LocaleSource = typeof LOCALE_SOURCES[number];

const ROUTE_LOCALE_PREFIXES: Array<{ prefix: string; locale: Locale }> = [
  { prefix: '/en', locale: 'en' },
  { prefix: '/es', locale: 'es' },
  { prefix: '/fr', locale: 'fr' },
  { prefix: '/de', locale: 'de' },
  { prefix: '/zh-cn', locale: 'zh-CN' },
];

export function isValidLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function isValidLocaleSource(value: unknown): value is LocaleSource {
  return typeof value === 'string' && (LOCALE_SOURCES as readonly string[]).includes(value);
}

export function detectFromAcceptLanguage(header: string | null): Locale {
  if (!header) return DEFAULT_LOCALE;
  const preferences = header
    .split(',')
    .map((entry, index) => {
      const [language, ...params] = entry.trim().toLowerCase().split(';');
      const qualityParam = params.find((param) => param.trim().startsWith('q='));
      const quality = qualityParam ? Number.parseFloat(qualityParam.trim().slice(2)) : 1;
      return { language, quality: Number.isFinite(quality) ? quality : 0, index };
    })
    .filter((preference) => preference.language && preference.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const { language } of preferences) {
    if (language.startsWith('pt')) return 'pt-BR';
    if (language.startsWith('en')) return 'en';
    if (language.startsWith('es')) return 'es';
    if (language.startsWith('fr')) return 'fr';
    if (language.startsWith('de')) return 'de';
    if (language.startsWith('zh')) return 'zh-CN';
  }
  return DEFAULT_LOCALE;
}

export function detectLocaleFromPathname(pathname: string): Locale | null {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  for (const { prefix, locale } of ROUTE_LOCALE_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) return locale;
  }
  return null;
}

export const LOCALE_LABELS: Record<Locale, { native: string; flag: string }> = {
  'pt-BR': { native: 'Português (Brasil)', flag: 'BR' },
  en: { native: 'English', flag: 'EN' },
  es: { native: 'Español', flag: 'ES' },
  fr: { native: 'Français', flag: 'FR' },
  de: { native: 'Deutsch', flag: 'DE' },
  'zh-CN': { native: '简体中文', flag: 'ZH' },
};

