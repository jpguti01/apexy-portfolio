'use client';

import { ANALYTICS_CONSENT_COOKIE } from '@/lib/privacy/analytics-consent';

export function AnalyticsConsentSettings() {
  function reset() {
    document.cookie = `${ANALYTICS_CONSENT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
    window.location.reload();
  }

  return (
    <button type="button" onClick={reset} className="mt-3 text-sm font-medium text-brand-primary underline">
      Rever escolha de cookies analíticos
    </button>
  );
}
