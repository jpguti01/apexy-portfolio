import type { Locale } from '@/i18n/config';
import { absoluteUrl } from './site';

export type SeoRouteKind =
  | 'home'
  | 'pricing'
  | 'onlineNutritionist'
  | 'mealPlannerApp'
  | 'workoutApp'
  | 'personalTrainerOnline';
export type SeoMarketKey = 'br' | 'us';

export type SeoMarket = {
  key: SeoMarketKey;
  label: string;
  country: string;
  locale: Locale;
  hreflang: string;
  ogLocale: string;
  currency: string;
  measurementSystem: 'metric' | 'imperial';
  paths: Record<SeoRouteKind, string>;
};

export const ENGLISH_LONG_TAIL_PATHS = [
  '/en/nutrition-coaching-app',
  '/en/personal-trainer-app',
  '/en/fitness-coach-software',
] as const;

export const SEO_MARKETS: SeoMarket[] = [
  {
    key: 'br',
    label: 'Brazil',
    country: 'BR',
    locale: 'pt-BR',
    hreflang: 'pt-BR',
    ogLocale: 'pt_BR',
    currency: 'BRL',
    measurementSystem: 'metric',
    paths: {
      home: '/',
      pricing: '/precos',
      onlineNutritionist: '/nutricionista-online',
      mealPlannerApp: '/app-de-dieta',
      workoutApp: '/app-de-treino',
      personalTrainerOnline: '/personal-trainer-online',
    },
  },
  {
    key: 'us',
    label: 'United States',
    country: 'US',
    locale: 'en',
    hreflang: 'en-US',
    ogLocale: 'en_US',
    currency: 'USD',
    measurementSystem: 'imperial',
    paths: {
      home: '/en',
      pricing: '/en/pricing',
      onlineNutritionist: '/en/online-nutritionist',
      mealPlannerApp: '/en/meal-planner-app',
      workoutApp: '/en/workout-app',
      personalTrainerOnline: '/en/personal-trainer-online',
    },
  },
];

export const INTERNATIONAL_PUBLIC_PATHS = SEO_MARKETS
  .flatMap((market) => Object.values(market.paths))
  .concat([...ENGLISH_LONG_TAIL_PATHS])
  .filter((path) => path.startsWith('/en'));

export function marketPath(kind: SeoRouteKind, marketKey: SeoMarketKey): string {
  const market = SEO_MARKETS.find((item) => item.key === marketKey);
  return market?.paths[kind] ?? SEO_MARKETS[0]!.paths[kind];
}

export function languageAlternatesFor(kind: SeoRouteKind): Record<string, string> {
  return {
    ...Object.fromEntries(SEO_MARKETS.map((market) => [market.hreflang, market.paths[kind]])),
    'x-default': marketPath(kind, 'br'),
  };
}

export function absoluteLanguageAlternatesFor(kind: SeoRouteKind): Record<string, string> {
  const alternates = languageAlternatesFor(kind);
  return Object.fromEntries(
    Object.entries(alternates).map(([locale, path]) => [locale, absoluteUrl(path)]),
  );
}
