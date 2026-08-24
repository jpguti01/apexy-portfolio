'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Sparkles, Calendar } from 'lucide-react';
import { AdherenceGauge } from './adherence-gauge';
import { HelpContextButton } from '@/components/academy/help-context-button';

type Props = {
  doctorName: string;
  consultasHoje: number;
  attentionCount: number;
  weeklyAdherencePct: number;
  onOpenBriefing: () => void;
};

function greetingKeyFor(date: Date): 'morning' | 'afternoon' | 'evening' {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'afternoon';
  return 'evening';
}

function dateLabel(date: Date, locale: string): string {
  return date.toLocaleDateString(locale, { weekday: 'long', day: '2-digit', month: 'long' });
}

export function HeroGreeting(props: Props) {
  const t = useTranslations('doctor.dashboard.hero');
  const locale = useLocale();
  const now = new Date();
  const greeting = t(`greetings.${greetingKeyFor(now)}`);
  const dLabel = dateLabel(now, locale);
  const doctorPrefix = props.doctorName.endsWith('a') ? t('doctor_prefix_female') : t('doctor_prefix_male');

  return (
    <div
      data-design="2.0"
      className="rounded-card border border-[var(--color-border)] p-5 md:p-6 relative overflow-hidden"
      style={{ background: 'var(--color-bg2)' }}
    >
      <div
        className="absolute inset-0 opacity-50 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 80% 0%, rgb(var(--color-primary-rgb) / 0.08), transparent 60%)',
        }}
      />
      <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-text-muted/70 mb-1">
            <span className="capitalize">{dLabel}</span>
            {props.consultasHoje > 0 && (
              <> · <span className="text-text-primary font-medium">{t('consultations_today', { count: props.consultasHoje })}</span></>
            )}
          </p>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-syne font-bold text-text-primary" style={{ letterSpacing: '0' }}>
              {t('headline', { greeting, prefix: doctorPrefix, name: props.doctorName.split(' ')[0] })}
            </h1>
            <HelpContextButton menu="dashboard" />
          </div>
          <p className="text-sm text-text-muted mt-2">
            {props.attentionCount > 0
              ? <>{t('attention', { count: props.attentionCount })}</>
              : <>{t('all_clear')}</>
            }
          </p>

          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={props.onOpenBriefing}
              disabled={props.attentionCount === 0}
              className="inline-flex items-center gap-1.5 bg-brand-primary text-on-primary text-xs font-medium rounded-input px-3.5 py-2 active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles size={13} />{t('day_briefing')}
            </button>
            <Link
              href="/agenda"
              className="inline-flex items-center gap-1.5 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-xs font-medium rounded-input px-3.5 py-2 hover:bg-[var(--material-active)] transition-colors"
            >
              <Calendar size={13} />{t('full_agenda')}
            </Link>
          </div>
        </div>

        <div className="flex-shrink-0">
          <AdherenceGauge value={props.weeklyAdherencePct} size={104} label={t('weekly_adherence')} />
        </div>
      </div>
    </div>
  );
}
