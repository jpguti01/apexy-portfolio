'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Star, ShieldCheck } from 'lucide-react';
import type { TrustMetrics } from '@/lib/marketplace/trust';

interface Props {
  metrics: TrustMetrics;
}

export function TrustSummary({ metrics }: Props) {
  const locale = useLocale();
  const t = useTranslations('doctor.marketplace.trust_summary');

  if (metrics.total_reviews === 0) return null;

  const stars = [5, 4, 3, 2, 1] as const;
  const ratingFormatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <section className="apex-card p-4 space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-syne text-3xl font-extrabold">
              {ratingFormatter.format(metrics.average)}
            </span>
            <Star size={16} className="text-amber-400" fill="currentColor" />
          </div>
          <p className="text-[10px] text-text-muted mt-0.5">
            {t('reviews_count', { count: metrics.total_reviews })}
          </p>
        </div>
        {metrics.verified_count === metrics.total_reviews && (
          <div className="text-[10px] text-green-400 inline-flex items-center gap-1">
            <ShieldCheck size={10} /> {t('verified_all')}
          </div>
        )}
      </div>

      <div className="space-y-1">
        {stars.map((s) => {
          const count = metrics.distribution[s];
          const pct = metrics.total_reviews > 0 ? (count / metrics.total_reviews) * 100 : 0;
          return (
            <div key={s} className="flex items-center gap-2 text-[10px]">
              <span className="w-2 text-text-muted">{s}</span>
              <Star size={9} className="text-amber-400 flex-shrink-0" fill="currentColor" />
              <div className="flex-1 h-1.5 bg-[var(--material-control)] rounded-full overflow-hidden">
                <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-6 text-right text-text-muted font-mono">{count}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
