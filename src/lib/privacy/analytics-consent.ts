export const ANALYTICS_CONSENT_COOKIE = 'apex.analytics_consent';
export type AnalyticsConsent = 'granted' | 'denied';

export function isAnalyticsConsent(value: string | undefined): value is AnalyticsConsent {
  return value === 'granted' || value === 'denied';
}
