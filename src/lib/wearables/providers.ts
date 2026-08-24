export type CheckinWearableSource = 'apple_health' | 'google_fit' | 'wearable' | 'api'

export type WearableProviderStatus = 'live' | 'mobile_sdk' | 'beta' | 'planned' | 'legacy'

export type WearableProviderCategory =
  | 'platform'
  | 'watch'
  | 'ring'
  | 'training'
  | 'recovery'
  | 'scale'
  | 'glucose'
  | 'cardio'
  | 'nutrition'
  | 'other'

export type WearableDataOrigin =
  | 'apple_health'
  | 'health_connect'
  | 'samsung_health'
  | 'google_fit'
  | 'garmin'
  | 'oura'
  | 'whoop'
  | 'withings'
  | 'fitbit'
  | 'polar'
  | 'strava'
  | 'wahoo'
  | 'ultrahuman'
  | 'cronometer'
  | 'dexcom'
  | 'freestyle_libre'
  | 'abbott_libreview'
  | 'eight_sleep'
  | 'omron'
  | 'peloton'
  | 'zwift'
  | 'beurer'
  | 'hammerhead'
  | 'kardia'
  | 'suunto'
  | 'xiaomi'
  | 'wearable'

export interface WearableProviderInfo {
  slug: WearableDataOrigin
  label: string
  vendor: string
  category: WearableProviderCategory
  status: WearableProviderStatus
  source: CheckinWearableSource
  aliases: string[]
  featured?: boolean
  note?: string
}

export const WEARABLE_PROVIDERS: WearableProviderInfo[] = [
  {
    slug: 'apple_health',
    label: 'Apple Health / Apple Watch',
    vendor: 'Apple',
    category: 'platform',
    status: 'mobile_sdk',
    source: 'apple_health',
    featured: true,
    aliases: ['apple', 'apple_health_kit', 'apple_healthkit', 'healthkit', 'apple_watch'],
  },
  {
    slug: 'health_connect',
    label: 'Android Health Connect',
    vendor: 'Google',
    category: 'platform',
    status: 'mobile_sdk',
    source: 'google_fit',
    featured: true,
    aliases: ['health_connect', 'android_health_connect', 'google_health_connect'],
  },
  {
    slug: 'samsung_health',
    label: 'Samsung Health',
    vendor: 'Samsung',
    category: 'platform',
    status: 'mobile_sdk',
    source: 'google_fit',
    featured: true,
    aliases: ['samsung', 'samsung_health'],
  },
  {
    slug: 'garmin',
    label: 'Garmin Connect',
    vendor: 'Garmin',
    category: 'watch',
    status: 'live',
    source: 'wearable',
    featured: true,
    aliases: ['garmin', 'garmin_connect'],
  },
  {
    slug: 'oura',
    label: 'Oura Ring',
    vendor: 'Oura',
    category: 'ring',
    status: 'live',
    source: 'wearable',
    featured: true,
    aliases: ['oura', 'oura_ring'],
  },
  {
    slug: 'whoop',
    label: 'WHOOP',
    vendor: 'WHOOP',
    category: 'recovery',
    status: 'live',
    source: 'wearable',
    featured: true,
    aliases: ['whoop', 'whoop_v2'],
  },
  {
    slug: 'fitbit',
    label: 'Fitbit',
    vendor: 'Fitbit',
    category: 'watch',
    status: 'live',
    source: 'wearable',
    featured: true,
    aliases: ['fitbit'],
  },
  {
    slug: 'polar',
    label: 'Polar',
    vendor: 'Polar',
    category: 'watch',
    status: 'live',
    source: 'wearable',
    featured: true,
    aliases: ['polar'],
  },
  {
    slug: 'withings',
    label: 'Withings',
    vendor: 'Withings',
    category: 'scale',
    status: 'live',
    source: 'wearable',
    featured: true,
    aliases: ['withings'],
  },
  {
    slug: 'strava',
    label: 'Strava',
    vendor: 'Strava',
    category: 'training',
    status: 'live',
    source: 'wearable',
    featured: true,
    aliases: ['strava'],
  },
  {
    slug: 'wahoo',
    label: 'Wahoo',
    vendor: 'Wahoo',
    category: 'training',
    status: 'live',
    source: 'wearable',
    aliases: ['wahoo'],
  },
  {
    slug: 'ultrahuman',
    label: 'Ultrahuman',
    vendor: 'Ultrahuman',
    category: 'ring',
    status: 'live',
    source: 'wearable',
    aliases: ['ultrahuman'],
  },
  {
    slug: 'cronometer',
    label: 'Cronometer',
    vendor: 'Cronometer',
    category: 'nutrition',
    status: 'live',
    source: 'wearable',
    aliases: ['cronometer'],
  },
  {
    slug: 'dexcom',
    label: 'Dexcom CGM',
    vendor: 'Dexcom',
    category: 'glucose',
    status: 'live',
    source: 'wearable',
    aliases: ['dexcom', 'dexcom_v3'],
  },
  {
    slug: 'freestyle_libre',
    label: 'FreeStyle Libre',
    vendor: 'Abbott',
    category: 'glucose',
    status: 'live',
    source: 'wearable',
    aliases: ['freestyle_libre', 'freestyle_libre_ble', 'libre'],
  },
  {
    slug: 'abbott_libreview',
    label: 'Abbott LibreView',
    vendor: 'Abbott',
    category: 'glucose',
    status: 'live',
    source: 'wearable',
    aliases: ['abbott_libreview', 'libreview'],
  },
  {
    slug: 'eight_sleep',
    label: 'Eight Sleep',
    vendor: 'Eight Sleep',
    category: 'recovery',
    status: 'live',
    source: 'wearable',
    aliases: ['eight_sleep', '8sleep'],
  },
  {
    slug: 'omron',
    label: 'Omron',
    vendor: 'Omron',
    category: 'cardio',
    status: 'beta',
    source: 'wearable',
    aliases: ['omron', 'omron_ble'],
  },
  {
    slug: 'peloton',
    label: 'Peloton',
    vendor: 'Peloton',
    category: 'training',
    status: 'live',
    source: 'wearable',
    aliases: ['peloton'],
  },
  {
    slug: 'zwift',
    label: 'Zwift',
    vendor: 'Zwift',
    category: 'training',
    status: 'live',
    source: 'wearable',
    aliases: ['zwift'],
  },
  {
    slug: 'beurer',
    label: 'Beurer',
    vendor: 'Beurer',
    category: 'cardio',
    status: 'live',
    source: 'wearable',
    aliases: ['beurer', 'beurer_api', 'beurer_ble'],
  },
  {
    slug: 'hammerhead',
    label: 'Hammerhead',
    vendor: 'Hammerhead',
    category: 'training',
    status: 'live',
    source: 'wearable',
    aliases: ['hammerhead'],
  },
  {
    slug: 'kardia',
    label: 'Kardia',
    vendor: 'AliveCor',
    category: 'cardio',
    status: 'live',
    source: 'wearable',
    aliases: ['kardia'],
  },
  {
    slug: 'google_fit',
    label: 'Google Fit',
    vendor: 'Google',
    category: 'platform',
    status: 'legacy',
    source: 'google_fit',
    aliases: ['google_fit', 'googlefit'],
    note: 'Legado; Health Connect e o caminho principal no Android.',
  },
  {
    slug: 'suunto',
    label: 'Suunto',
    vendor: 'Suunto',
    category: 'watch',
    status: 'planned',
    source: 'wearable',
    aliases: ['suunto'],
  },
  {
    slug: 'xiaomi',
    label: 'Xiaomi / Mi Fitness',
    vendor: 'Xiaomi',
    category: 'watch',
    status: 'planned',
    source: 'wearable',
    aliases: ['xiaomi', 'mi_fitness', 'zepp_life'],
  },
  {
    slug: 'wearable',
    label: 'Outro dispositivo',
    vendor: 'Junction',
    category: 'other',
    status: 'live',
    source: 'wearable',
    aliases: ['wearable', 'other', 'unknown'],
  },
]

const PROVIDER_BY_ALIAS = new Map<string, WearableProviderInfo>()
for (const provider of WEARABLE_PROVIDERS) {
  PROVIDER_BY_ALIAS.set(provider.slug, provider)
  for (const alias of provider.aliases) {
    PROVIDER_BY_ALIAS.set(normalizeKey(alias), provider)
  }
}

export const FEATURED_WEARABLE_PROVIDERS = WEARABLE_PROVIDERS.filter(
  (provider) => provider.featured,
)

export function normalizeProviderSlug(slug: string | null | undefined): WearableDataOrigin {
  if (!slug) return 'wearable'
  return PROVIDER_BY_ALIAS.get(normalizeKey(slug))?.slug ?? 'wearable'
}

export function getWearableProvider(slug: string | null | undefined): WearableProviderInfo {
  return PROVIDER_BY_ALIAS.get(normalizeKey(slug ?? '')) ?? WEARABLE_PROVIDERS[WEARABLE_PROVIDERS.length - 1]
}

export function providerToCheckinSource(provider: string | null | undefined): CheckinWearableSource {
  return getWearableProvider(provider).source
}

export function formatProviderName(slug: string | null | undefined): string {
  return getWearableProvider(slug).label
}

export function isKnownWearableSource(source: string | null | undefined): boolean {
  if (!source) return false
  return source === 'apple_health' || source === 'google_fit' || source === 'wearable' || source === 'api'
}

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
}
