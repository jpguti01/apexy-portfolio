'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ANALYTICS_CONSENT_COOKIE, type AnalyticsConsent } from '@/lib/privacy/analytics-consent';

export function CookieConsent({ initialConsent }: { initialConsent: AnalyticsConsent | null }) {
  const t = useTranslations('common.cookie_consent');
  const [visible, setVisible] = useState(initialConsent === null);

  function choose(value: AnalyticsConsent) {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${ANALYTICS_CONSENT_COOKIE}=${value}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
    setVisible(false);
    window.location.reload();
  }

  if (!visible) return null;

  return (
    <section
      aria-label={t('aria_label')}
      className="fixed inset-x-3 bottom-3 z-[200] rounded-card border border-border-subtle bg-surface/95 px-3 py-3 shadow-2xl backdrop-blur-md sm:inset-x-0 sm:bottom-0 sm:rounded-none sm:border-x-0 sm:border-b-0 sm:px-4 sm:py-4"
    >
      <div className="mx-auto grid max-w-5xl gap-2 sm:flex sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="max-w-2xl">
          <p className="text-[13px] font-semibold leading-tight text-text-primary sm:text-sm">
            {t('title')}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-text-muted sm:mt-1 sm:text-xs sm:leading-relaxed">
            {t('description')}
          </p>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => choose('denied')}
            className="min-h-9 min-w-0 border border-border-subtle px-3 text-center text-xs font-medium leading-tight text-text-primary hover:bg-surface-hover sm:min-h-10 sm:px-4 sm:text-sm"
          >
            {t('necessary_only')}
          </button>
          <button
            type="button"
            onClick={() => choose('granted')}
            className="min-h-9 min-w-0 bg-brand-primary px-3 text-center text-xs font-semibold leading-tight text-on-primary hover:brightness-105 sm:min-h-10 sm:px-4 sm:text-sm"
          >
            {t('allow_analytics')}
          </button>
        </div>
      </div>
    </section>
  );
}
