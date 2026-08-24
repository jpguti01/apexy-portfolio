'use client';

import React from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Eye, TrendingUp, Star, CheckCircle2 } from 'lucide-react';
import type { MarketplaceDashboardStats } from '@/lib/doctor/dashboard-stats';

export function MarketplaceKpiBar({ stats }: { stats: MarketplaceDashboardStats | null }) {
  const locale = useLocale();
  const t = useTranslations('doctor.marketplace.kpi');
  const numberFormatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  if (!stats) {
    return (
      <div className="apex-card p-3 text-xs text-text-muted">
        {t('loading')}
      </div>
    );
  }

  const c = stats.completeness;
  const cTotal = Object.values(c.byLevel).reduce((s, l) => s + l.total, 0);
  const cPassed = Object.values(c.byLevel).reduce((s, l) => s + l.passed, 0);
  const cPct = cTotal > 0 ? Math.round((cPassed / cTotal) * 100) : 0;
  const cFirstMissing =
    c.byLevel.bronze.missing[0] ??
    c.byLevel.silver.missing[0] ??
    c.byLevel.gold.missing[0];

  const cards: { label: string; icon: React.ElementType; value: string; sub: string; tooltip: string; href?: string }[] = [
    {
      label: t('views_30d'),
      icon: Eye,
      value: stats.views30d.toString(),
      sub: stats.views7d > 0 ? t('views_7d', { count: stats.views7d }) : '—',
      tooltip: t('tooltips.views_30d'),
    },
    {
      label: t('conversion'),
      icon: TrendingUp,
      value: stats.conversionRate != null
        ? `${numberFormatter.format(stats.conversionRate)}%`
        : '—',
      sub: `${stats.appointmentsConfirmed30d}/${stats.views30d}`,
      tooltip: t('tooltips.conversion'),
    },
    {
      label: t('nps'),
      icon: Star,
      value: stats.reviewSummary
        ? numberFormatter.format(stats.reviewSummary.average)
        : '—',
      sub: stats.reviewSummary
        ? t('reviews_count', { count: stats.reviewSummary.total })
        : t('no_reviews'),
      tooltip: t('tooltips.nps'),
    },
    {
      label: t('completeness'),
      icon: CheckCircle2,
      value: `${cPct}%`,
      sub: cFirstMissing ? `+${t(`criteria.${cFirstMissing.id}`)}` : t('profile_complete'),
      tooltip: t('tooltips.completeness'),
      href: '/preferencias',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {cards.map((c) => {
        const Icon = c.icon;
        const inner = (
          <div className="apex-card p-3 h-full" title={c.tooltip}>
            <div className="flex items-center gap-1.5 mb-1">
              <Icon size={12} className="text-text-muted" />
              <p className="text-[10px] uppercase tracking-wider text-text-muted">{c.label}</p>
            </div>
            <p className="font-syne text-lg font-extrabold text-text-primary">{c.value}</p>
            <p className="text-[10px] text-text-muted truncate">{c.sub}</p>
          </div>
        );
        return c.href ? (
          <Link key={c.label} href={c.href} className="block hover:opacity-80 transition-opacity">{inner}</Link>
        ) : (
          <div key={c.label}>{inner}</div>
        );
      })}
    </div>
  );
}
