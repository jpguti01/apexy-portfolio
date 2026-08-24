'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CircleStop, Plus, Syringe, X } from 'lucide-react';
import type { HormoneCareAction } from '@/lib/hormone-care/schemas';
import {
  HORMONE_CATEGORIES,
  HORMONE_DOSE_UNITS,
  HORMONE_ROUTES,
  type HormoneCategory,
  type HormonePathway,
  type HormoneRoute,
  type HormoneTherapy,
} from '@/lib/hormone-care/types';

type Props = {
  pathway: HormonePathway;
  therapies: HormoneTherapy[];
  submitting: boolean;
  onSubmit: (action: HormoneCareAction) => Promise<boolean>;
};

const CONTROL_CLASS = 'rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted/60 outline-none transition-colors focus:border-brand-primary';

export function TherapySection({ pathway, therapies, submitting, onSubmit }: Props) {
  const t = useTranslations('hormone-care');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HormoneCategory>(
    pathway === 'trt_prescribed' ? 'testosterone' : 'anabolic_androgenic_steroid',
  );
  const [route, setRoute] = useState<HormoneRoute>('injectable');
  const [doseValue, setDoseValue] = useState('');
  const [doseUnit, setDoseUnit] = useState<(typeof HORMONE_DOSE_UNITS)[number]>('mg');
  const [frequency, setFrequency] = useState('');
  const [prescribed, setPrescribed] = useState(pathway === 'trt_prescribed');
  const [startedOn, setStartedOn] = useState('');
  const [notes, setNotes] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const saved = await onSubmit({
      action: 'add_therapy',
      name,
      category,
      route,
      doseValue: doseValue ? Number(doseValue) : null,
      doseUnit: doseValue ? doseUnit : null,
      frequencyLabel: frequency,
      medicallyPrescribed: prescribed,
      startedOn: startedOn || null,
      notes,
    });
    if (saved) {
      setName(''); setDoseValue(''); setFrequency(''); setStartedOn(''); setNotes(''); setOpen(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-syne text-base font-bold text-text-primary">{t('therapy.title')}</h2>
          <p className="mt-1 text-xs text-text-muted">{t('therapy.record_disclaimer')}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-10 items-center gap-2 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 text-xs font-semibold text-text-primary"
        >
          {open ? <X size={15} /> : <Plus size={15} />}
          {open ? t('common.cancel') : t('therapy.add')}
        </button>
      </div>

      {open && (
        <form onSubmit={submit} className="grid gap-4 border-y border-[var(--color-hairline)] py-5 md:grid-cols-2">
          <label className="space-y-2 md:col-span-2">
            <span className="text-xs font-semibold text-text-muted">{t('therapy.name')}</span>
            <input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('therapy.name_placeholder')} className={`${CONTROL_CLASS} w-full`} />
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-text-muted">{t('therapy.category')}</span>
            <select value={category} onChange={(e) => setCategory(e.target.value as HormoneCategory)} className={`${CONTROL_CLASS} w-full`}>
              {HORMONE_CATEGORIES.map((value) => <option key={value} value={value}>{t(`therapy.category_${value}`)}</option>)}
            </select>
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-text-muted">{t('therapy.route')}</span>
            <select value={route} onChange={(e) => setRoute(e.target.value as HormoneRoute)} className={`${CONTROL_CLASS} w-full`}>
              {HORMONE_ROUTES.map((value) => <option key={value} value={value}>{t(`therapy.route_${value}`)}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-[1fr_110px] gap-2">
            <label className="space-y-2">
              <span className="text-xs font-semibold text-text-muted">{t('therapy.dose')}</span>
              <input type="number" min="0.001" max="100000" step="0.001" value={doseValue} onChange={(e) => setDoseValue(e.target.value)} className={`${CONTROL_CLASS} w-full`} />
            </label>
            <label className="space-y-2">
              <span className="text-xs font-semibold text-text-muted">{t('therapy.unit')}</span>
              <select value={doseUnit} onChange={(e) => setDoseUnit(e.target.value as typeof doseUnit)} className={`${CONTROL_CLASS} w-full`}>
                {HORMONE_DOSE_UNITS.map((value) => <option key={value} value={value}>{value.toUpperCase()}</option>)}
              </select>
            </label>
          </div>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-text-muted">{t('therapy.frequency')}</span>
            <input maxLength={80} value={frequency} onChange={(e) => setFrequency(e.target.value)} placeholder={t('therapy.frequency_placeholder')} className={`${CONTROL_CLASS} w-full`} />
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-text-muted">{t('therapy.started_on')}</span>
            <input type="date" value={startedOn} onChange={(e) => setStartedOn(e.target.value)} className={`${CONTROL_CLASS} w-full`} />
          </label>
          <label className="flex items-center gap-3 self-end pb-3">
            <input type="checkbox" checked={prescribed} onChange={(e) => setPrescribed(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
            <span className="text-xs text-text-primary">{t('therapy.prescribed')}</span>
          </label>
          <label className="space-y-2 md:col-span-2">
            <span className="text-xs font-semibold text-text-muted">{t('therapy.notes')}</span>
            <textarea maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${CONTROL_CLASS} min-h-[72px] w-full resize-y py-3`} />
          </label>
          <button type="submit" disabled={submitting} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-input bg-brand-primary px-4 text-xs font-bold text-on-primary disabled:opacity-50 md:w-fit">
            <Syringe size={15} />{submitting ? t('common.saving') : t('therapy.save')}
          </button>
        </form>
      )}

      <div className="space-y-2">
        {therapies.length === 0 && <p className="border-y border-[var(--color-hairline)] py-6 text-sm text-text-muted">{t('therapy.empty')}</p>}
        {therapies.map((therapy) => (
          <article key={therapy.id} className="grid gap-3 rounded-card border border-[var(--color-border)] bg-surface p-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-syne text-sm font-bold text-text-primary">{therapy.name}</h3>
                <span className="rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[10px] text-text-muted">{t(`therapy.category_${therapy.category}`)}</span>
              </div>
              <p className="mt-1 text-xs text-text-muted">
                {t(`therapy.route_${therapy.route}`)}
                {therapy.dose_value != null ? ` · ${therapy.dose_value} ${therapy.dose_unit?.toUpperCase() ?? ''}` : ''}
                {therapy.frequency_label ? ` · ${therapy.frequency_label}` : ''}
              </p>
            </div>
            {therapy.active && (
              <button type="button" disabled={submitting} onClick={() => onSubmit({ action: 'archive_therapy', therapyId: therapy.id })} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-input border border-[var(--color-border)] px-3 text-xs text-text-muted hover:text-text-primary disabled:opacity-50">
                <CircleStop size={14} />{t('therapy.archive')}
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
