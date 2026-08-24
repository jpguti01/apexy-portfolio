'use client';

import { Lightbulb, MapPin, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { DoctorLeadInfo } from '@/lib/marketplace/matchmaking';

interface Props {
  leads: DoctorLeadInfo[];
}

function relativeDate(
  iso: string,
  t: (key: string, values?: Record<string, number | string>) => string,
): string {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / 86400_000);
  if (days < 1) return t('today');
  if (days === 1) return t('yesterday');
  if (days < 7) return t('days_ago', { count: days });
  return t('weeks_ago', { count: Math.floor(days / 7) });
}

export function RecentLeadsCard({ leads }: Props) {
  const t = useTranslations('doctor.marketplace.recent_leads');

  if (leads.length === 0) return null;

  return (
    <section className="apex-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
          <Sparkles size={14} className="text-brand-primary" /> {t('title')}
        </h3>
        <span className="text-[10px] text-text-muted">{t('last_30d', { count: leads.length })}</span>
      </div>
      <div className="space-y-2">
        {leads.map((lead) => (
          <article key={lead.match_id} className="border-l-2 border-brand-primary-soft-40 pl-3 py-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-medium">
                {lead.patient_first_name ? t('anonymous_named', { name: lead.patient_first_name }) : t('anonymous')}
              </p>
              <div className="flex items-center gap-1 flex-shrink-0">
                <span className="text-[10px] text-brand-primary font-medium">{lead.score}</span>
                <span className="text-[9px] text-text-muted">/100</span>
              </div>
            </div>
            <p className="text-[11px] text-text-muted line-clamp-1 mt-0.5">{lead.goal}</p>
            <p className="inline-flex max-w-full items-center gap-1 text-[10px] text-brand-primary/80 line-clamp-1 mt-0.5">
              <Lightbulb size={10} className="shrink-0" />
              <span className="truncate">{lead.reason}</span>
            </p>
            <div className="flex items-center gap-2 text-[10px] text-text-muted/70 mt-1">
              {lead.city && <span className="inline-flex items-center gap-0.5"><MapPin size={8} /> {lead.city}</span>}
              <span>{relativeDate(lead.created_at, t)}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
