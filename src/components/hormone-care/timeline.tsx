'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Activity, Gauge } from 'lucide-react';
import { evaluateHormoneSafety } from '@/lib/hormone-care/safety';
import type { HormoneCheckin } from '@/lib/hormone-care/types';
import { cn } from '@/lib/utils';

const LEVEL_STYLE = {
  stable: 'border-brand-primary/30 bg-brand-primary/8 text-brand-primary',
  attention: 'border-brand-yellow/30 bg-brand-yellow/8 text-brand-yellow',
  urgent: 'border-brand-orange/30 bg-brand-orange/8 text-brand-orange',
  emergency: 'border-brand-red/30 bg-brand-red/8 text-brand-red',
} as const;

export function HormoneTimeline({ checkins }: { checkins: HormoneCheckin[] }) {
  const t = useTranslations('hormone-care');
  const locale = useLocale();
  const formatter = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

  return (
    <section className="space-y-4">
      <h2 className="font-syne text-base font-bold text-text-primary">{t('timeline.title')}</h2>
      {checkins.length === 0 && <p className="border-y border-[var(--color-hairline)] py-6 text-sm text-text-muted">{t('timeline.empty')}</p>}
      <div className="divide-y divide-[var(--color-hairline)] border-y border-[var(--color-hairline)]">
        {checkins.slice(0, 20).map((checkin) => {
          const safety = evaluateHormoneSafety(checkin);
          const ratings = [checkin.energy, checkin.mood, checkin.recovery].filter((value): value is number => value != null);
          const average = ratings.length ? (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1) : null;
          return (
            <article key={checkin.id} className="grid gap-3 py-4 sm:grid-cols-[150px_1fr_auto] sm:items-start">
              <div>
                <p className="text-xs font-semibold text-text-primary">{formatter.format(new Date(`${checkin.checkin_date}T00:00:00Z`))}</p>
                <p className="mt-1 text-[10px] uppercase text-text-muted">{t(`timeline.${checkin.source}`)}</p>
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-3 text-xs text-text-muted">
                  {average && <span className="inline-flex items-center gap-1"><Activity size={12} />{average}/5</span>}
                  {checkin.systolic_bp && checkin.diastolic_bp && <span className="inline-flex items-center gap-1"><Gauge size={12} />{t('timeline.bp')} {checkin.systolic_bp}/{checkin.diastolic_bp}</span>}
                </div>
                {checkin.symptoms.length > 0 && <p className="text-xs leading-relaxed text-text-muted">{checkin.symptoms.map((symptom) => t(`checkin.symptom_${symptom}`)).join(' · ')}</p>}
                {checkin.notes && <p className="text-xs leading-relaxed text-text-primary">{checkin.notes}</p>}
              </div>
              <span className={cn('w-fit rounded-full border px-2 py-1 text-[10px] font-bold uppercase', LEVEL_STYLE[safety.level])}>{t(`overview.${safety.level}`)}</span>
            </article>
          );
        })}
      </div>
    </section>
  );
}
