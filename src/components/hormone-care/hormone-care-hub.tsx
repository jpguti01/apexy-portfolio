'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Activity, AlertTriangle, CalendarDays, Loader2, ShieldCheck, Syringe } from 'lucide-react';
import { ActivationForm } from './activation-form';
import { CheckinSection } from './checkin-section';
import { HormoneControlDashboard } from './control-dashboard';
import { TherapySection } from './therapy-section';
import { HormoneTimeline } from './timeline';
import { HormoneProfileSummary } from './profile-summary';
import { evaluateHormoneSafety } from '@/lib/hormone-care/safety';
import type { HormoneCareAction } from '@/lib/hormone-care/schemas';
import type { HormoneCareData } from '@/lib/hormone-care/types';
import { cn } from '@/lib/utils';

type Props = { mode: 'patient' | 'doctor'; patientId?: string };
type ApiResponse = { data?: HormoneCareData; adultEligible?: boolean; error?: string };

const LEVEL_STYLE = {
  stable: 'border-brand-primary/30 bg-brand-primary/8 text-brand-primary',
  attention: 'border-brand-yellow/30 bg-brand-yellow/8 text-brand-yellow',
  urgent: 'border-brand-orange/30 bg-brand-orange/8 text-brand-orange',
  emergency: 'border-brand-red/40 bg-brand-red/10 text-brand-red',
} as const;

export function HormoneCareHub({ mode, patientId }: Props) {
  const t = useTranslations('hormone-care');
  const [data, setData] = useState<HormoneCareData | null>(null);
  const [adultEligible, setAdultEligible] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);

  const endpoint = patientId ? `/api/hormone-care?patientId=${encodeURIComponent(patientId)}` : '/api/hormone-care';

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch(endpoint, { cache: 'no-store' });
      const payload = await response.json() as ApiResponse;
      if (!response.ok || !payload.data) throw new Error(payload.error ?? 'generic');
      setData(payload.data);
      setAdultEligible(payload.adultEligible ?? true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'generic');
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => { void load(); }, [load]);

  async function submit(action: HormoneCareAction): Promise<boolean> {
    setSubmitting(true); setError(null);
    try {
      const response = await fetch('/api/hormone-care', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...action, ...(patientId ? { patientId } : {}) }),
      });
      const payload = await response.json() as ApiResponse;
      if (!response.ok || !payload.data) throw new Error(payload.error ?? 'generic');
      setData(payload.data);
      if (action.action === 'upsert_profile') setEditingProfile(false);
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'generic');
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  const latest = data?.checkins[0] ?? null;
  const safety = useMemo(() => latest ? evaluateHormoneSafety(latest) : null, [latest]);

  if (loading) return <div className="flex min-h-[240px] items-center justify-center gap-2 text-sm text-text-muted"><Loader2 size={18} className="animate-spin" />{t('loading')}</div>;
  if (!data) return <div className="rounded-md border border-brand-red/30 bg-brand-red/8 p-4 text-sm text-brand-red">{t('errors.generic')}</div>;

  const translatedError = error
    ? t(error === 'adult_only' || error === 'profile_required' || error === 'future_checkin' || error === 'hormone_use_required' ? `errors.${error}` : 'errors.generic')
    : null;

  if (!data.profile) {
    return (
      <div className="space-y-5">
        {mode === 'doctor' && <p className="text-sm text-text-muted">{t('doctor.not_active')}</p>}
        {translatedError && <div className="rounded-md border border-brand-red/30 bg-brand-red/8 p-4 text-sm text-brand-red">{translatedError}</div>}
        <ActivationForm adultEligible={adultEligible} submitting={submitting} onSubmit={submit} />
      </div>
    );
  }

  if (editingProfile) {
    return (
      <div className="space-y-5">
        {translatedError && <div className="rounded-md border border-brand-red/30 bg-brand-red/8 p-4 text-sm text-brand-red">{translatedError}</div>}
        <ActivationForm
          key={`${data.profile.pathway}-${data.profile.updated_at}`}
          adultEligible={adultEligible}
          submitting={submitting}
          onSubmit={submit}
          initialProfile={data.profile}
          onCancel={() => setEditingProfile(false)}
        />
      </div>
    );
  }

  const activeTherapies = data.therapies.filter((therapy) => therapy.active);
  const level = safety?.level ?? 'stable';
  const SafetyIcon = level === 'stable' ? ShieldCheck : AlertTriangle;

  return (
    <div className="space-y-9">
      {mode === 'doctor' && <p className="text-sm text-text-muted">{t('doctor.intro')}</p>}
      {translatedError && <div className="rounded-md border border-brand-red/30 bg-brand-red/8 p-4 text-sm text-brand-red">{translatedError}</div>}

      <HormoneProfileSummary profile={data.profile} onEdit={() => setEditingProfile(true)} />

      {data.profile.pathway === 'no_hormone_use' ? (
        <section className="border-y border-brand-primary/25 bg-brand-primary/5 py-8 text-center">
          <ShieldCheck size={28} className="mx-auto text-brand-primary" />
          <h2 className="mt-4 font-syne text-lg font-bold text-text-primary">{t('profile.no_use_title')}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">{t('profile.no_use_body')}</p>
        </section>
      ) : <>

      <section className={cn('border-y px-0 py-5', LEVEL_STYLE[level])} aria-live="polite">
        <div className="flex items-start gap-3">
          <SafetyIcon size={22} className="mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-syne text-sm font-bold">{t(`safety.${level}_title`)}</p>
            <p className="mt-1 text-xs leading-relaxed opacity-90">{t(`safety.${level}_body`)}</p>
            {safety && safety.reasons.length > 0 && <p className="mt-2 text-xs font-semibold">{safety.reasons.map((reason) => t(`safety.${reason}`)).join(' · ')}</p>}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Metric icon={Activity} label={t('overview.latest_checkin')} value={latest?.checkin_date ?? t('overview.no_checkin')} />
        <Metric icon={Syringe} label={t('overview.active_therapies')} value={String(activeTherapies.length)} />
        <Metric icon={CalendarDays} label={t('overview.tracked_days')} value={String(data.checkins.length)} />
      </section>

      <HormoneControlDashboard
        therapies={data.therapies}
        checkins={data.checkins}
        labExams={data.labExams ?? []}
      />

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.72fr)]">
        <div className="space-y-10">
          <TherapySection pathway={data.profile.pathway} therapies={data.therapies} submitting={submitting} onSubmit={submit} />
          <HormoneTimeline checkins={data.checkins} />
        </div>
        <div className="xl:border-l xl:border-[var(--color-hairline)] xl:pl-8">
          <CheckinSection submitting={submitting} onSubmit={submit} />
        </div>
      </div>
      </>}
    </div>
  );
}
function Metric({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) {
  return (
    <article className="min-h-[112px] rounded-card border border-[var(--color-border)] bg-surface p-4">
      <Icon size={17} className="text-brand-primary" />
      <p className="mt-4 text-[10px] font-semibold uppercase text-text-muted">{label}</p>
      <p className="mt-1 truncate font-syne text-lg font-bold text-text-primary">{value}</p>
    </article>
  );
}
