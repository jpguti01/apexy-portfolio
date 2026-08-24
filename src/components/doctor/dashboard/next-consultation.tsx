'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, CalendarPlus, Sparkles } from 'lucide-react';

export type NextAppt = {
  id: string;
  patientId: string;
  patientName: string;
  patientAvatarUrl?: string | null;
  type: string;
  status: string;
  time: string;
  durationMin: number;
  patientGoal: string | null;
};

type Props = { appointment: NextAppt | null };

const STATUS_STYLE: Record<string, string> = {
  confirmed: 'bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30',
  aguardando_pagamento: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
  pre_reservado: 'bg-[var(--material-control)] text-text-muted border-[var(--color-border)]',
};

function initialsOf(name: string): string {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() || '?';
}

export function NextConsultation({ appointment }: Props) {
  const t = useTranslations('doctor.dashboard.next_consultation');
  if (!appointment) {
    return (
      <div
        data-design="2.0"
        className="relative flex min-h-[180px] overflow-hidden rounded-card border border-[var(--color-border)] p-5"
        style={{ background: 'var(--color-bg2)' }}
      >
        <span
          aria-hidden
          className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[rgb(var(--color-primary-rgb)/0.10)] blur-2xl"
        />
        <div className="relative flex w-full flex-col justify-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted/70">{t('title')}</p>
          <h3 className="mt-2 text-lg font-bold text-text-primary">{t('empty')}</h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Dia bom para briefings, reativações e abertura de novos horários.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('apex:cmdk:open'))}
              className="inline-flex items-center justify-center gap-1.5 rounded-input border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-3 py-2 text-xs font-medium text-brand-primary transition-colors hover:bg-brand-primary-soft-15"
            >
              <Sparkles size={12} /> Briefing
            </button>
            <Link
              href="/agenda"
              className="inline-flex items-center justify-center gap-1.5 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-[var(--material-active)]"
            >
              <CalendarPlus size={12} /> Horários
            </Link>
          </div>
        </div>
      </div>
    );
  }
  const a = appointment;
  const typeLabel = t.has(`types.${a.type}`) ? t(`types.${a.type}`) : a.type;
  const statusLabel = t.has(`statuses.${a.status}`) ? t(`statuses.${a.status}`) : a.status.toUpperCase();
  const statusClass = STATUS_STYLE[a.status] ?? 'bg-[var(--material-control)] text-text-muted border-[var(--color-border)]';

  return (
    <div
      data-design="2.0"
      className="rounded-card border border-[var(--color-border)] p-5 flex flex-col "
      style={{ background: 'var(--color-bg2)' }}
    >
      <h3 className="text-[9px] font-semibold text-text-muted/70 uppercase tracking-widest mb-3">{t('title')}</h3>

      <div className="flex items-start gap-3 mb-3">
        {a.patientAvatarUrl ? (

          <img
            src={a.patientAvatarUrl}
            alt={a.patientName}
            width={44}
            height={44}
            className="w-11 h-11 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-11 h-11 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-bold text-on-primary">{initialsOf(a.patientName)}</span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-text-primary truncate">{a.patientName}</p>
            <span className={`text-[9px] uppercase tracking-wider rounded-full border px-2 py-0.5 ${statusClass}`}>
              {statusLabel}
            </span>
          </div>
          <p className="text-xs text-text-muted mt-0.5">
            {typeLabel} · {a.time} · {a.durationMin}min
          </p>
        </div>
      </div>

      <div className="bg-[var(--material-control)] border border-[var(--color-hairline)] rounded-input p-3 mb-3">
        <p className="text-[10px] uppercase tracking-widest text-text-muted/70 mb-1">{t('focus_label')}</p>
        <p className="text-xs text-text-primary">{a.patientGoal ?? t('no_goal')}</p>
      </div>

      <Link
        href={`/pacientes/${a.patientId}`}
        className="mt-auto inline-flex items-center justify-center gap-1.5 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-xs font-medium rounded-input px-3.5 py-2 hover:bg-[var(--material-active)] transition-colors"
      >
        {t('open_profile')} <ArrowRight size={12} />
      </Link>
    </div>
  );
}
