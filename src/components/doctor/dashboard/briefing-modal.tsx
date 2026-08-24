'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { X, Sparkles, FileText } from 'lucide-react';
import type { AttentionItem } from '@/lib/doctor/dashboard-alerts';

type Props = {
  items: AttentionItem[];
  onClose: () => void;
};

const REASON_BADGE: Record<AttentionItem['reason'], string> = {
  no_checkin:      'bg-red-500/10 text-red-400 border-red-500/30',
  stale_checkin:   'bg-amber-500/10 text-amber-500 border-amber-500/30',
  plan_expiring:   'bg-blue-500/10 text-blue-500 border-blue-500/30',
  overdue_payment: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
};

function initialsOf(name: string): string {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() || '?';
}

function formatShortDate(date: string, locale: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
}

export function BriefingModal({ items, onClose }: Props) {
  const t = useTranslations('doctor.dashboard.briefing');
  const locale = useLocale();

  function detailFor(item: AttentionItem): string {
    if (item.reason === 'no_checkin') return t('details.no_checkin');
    if (item.reason === 'stale_checkin' && item.daysSinceCheckin != null) {
      return t('details.stale_checkin', { days: item.daysSinceCheckin });
    }
    if (item.reason === 'plan_expiring' && item.validUntil) {
      return t('details.plan_expiring', { date: formatShortDate(item.validUntil, locale) });
    }
    return item.detail;
  }

  return (
    <div data-design="2.0" className="fixed inset-0 z-50 flex justify-end bg-black/55 p-0 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        className="flex h-full w-full max-w-[480px] flex-col overflow-hidden rounded-none border-l border-[var(--color-border-mid)] bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:rounded-card sm:border"
      >
        <div className="flex items-center justify-between p-5 border-b border-[var(--color-hairline)]">
          <div>
            <h3 className="font-syne font-bold text-text-primary text-base">{t('title')}</h3>
            <p className="text-xs text-text-muted mt-0.5">{t('summary', { count: items.length })}</p>
          </div>
          <button onClick={onClose} aria-label={t('close')}><X size={16} className="text-text-muted hover:text-text-primary" /></button>
        </div>

        <ul className="flex-1 overflow-y-auto divide-y divide-[var(--color-hairline)]">
          {items.map(item => (
            <li key={`${item.patientId}-${item.reason}`} className="p-4 flex items-center gap-3">
              {item.patientAvatarUrl ? (

                <img
                  src={item.patientAvatarUrl}
                  alt={item.patientName}
                  width={36}
                  height={36}
                  className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-on-primary">{initialsOf(item.patientName)}</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary truncate">{item.patientName}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className={`text-[9px] uppercase tracking-wider rounded-full border px-2 py-0.5 ${REASON_BADGE[item.reason]}`}>
                    {t(`reasons.${item.reason}`)}
                  </span>
                  <span className="text-[10px] text-text-muted">{detailFor(item)}</span>
                </div>
              </div>
              <div className="flex flex-col gap-1 flex-shrink-0">
                <Link
                  href={`/clinico?patient=${item.patientId}`}
                  className="inline-flex items-center justify-center gap-1 bg-brand-primary-soft-10 border border-brand-primary-soft-30 text-brand-primary text-[10px] font-medium rounded-input px-2 py-1"
                >
                  <Sparkles size={10} />{t('apex_clinical')}
                </Link>
                <Link
                  href={`/pacientes/${item.patientId}`}
                  className="inline-flex items-center justify-center gap-1 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-[10px] font-medium rounded-input px-2 py-1 hover:bg-[var(--material-active)]"
                >
                  <FileText size={10} />{t('profile')}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
