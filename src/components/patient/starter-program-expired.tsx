'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, CalendarClock } from 'lucide-react';

export function StarterProgramExpired() {
  const t = useTranslations('onboarding');
  return (
    <section className="rounded-card border border-brand-primary/30 bg-brand-primary/[0.06] p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-brand-primary/15 text-brand-primary">
          <CalendarClock size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-text-primary">{t('reveal_free.expired_title')}</h2>
          <p className="mt-1 text-sm leading-relaxed text-text-muted">{t('reveal_free.expired_body')}</p>
          <Link href="/conta/plano" className="btn-primary mt-4 inline-flex items-center gap-2">
            {t('reveal_free.expired_cta')}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
