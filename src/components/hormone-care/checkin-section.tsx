'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Save } from 'lucide-react';
import type { HormoneCareAction } from '@/lib/hormone-care/schemas';
import { HORMONE_SYMPTOMS, type HormoneSymptom } from '@/lib/hormone-care/types';
import { cn } from '@/lib/utils';

type Props = { submitting: boolean; onSubmit: (action: HormoneCareAction) => Promise<boolean> };
type RatingKey = 'energy' | 'mood' | 'libido' | 'sleepQuality' | 'recovery';

const RATING_FIELDS: Array<{ key: RatingKey; translation: 'energy' | 'mood' | 'libido' | 'sleep' | 'recovery' }> = [
  { key: 'energy', translation: 'energy' },
  { key: 'mood', translation: 'mood' },
  { key: 'libido', translation: 'libido' },
  { key: 'sleepQuality', translation: 'sleep' },
  { key: 'recovery', translation: 'recovery' },
];

const CONTROL_CLASS = 'rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted/60 outline-none transition-colors focus:border-brand-primary';

export function CheckinSection({ submitting, onSubmit }: Props) {
  const t = useTranslations('hormone-care');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ratings, setRatings] = useState<Record<RatingKey, number | null>>({ energy: null, mood: null, libido: null, sleepQuality: null, recovery: null });
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [symptoms, setSymptoms] = useState<HormoneSymptom[]>([]);
  const [notes, setNotes] = useState('');

  function toggleSymptom(symptom: HormoneSymptom) {
    setSymptoms((current) => current.includes(symptom) ? current.filter((item) => item !== symptom) : [...current, symptom]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const saved = await onSubmit({
      action: 'upsert_checkin', date,
      energy: ratings.energy, mood: ratings.mood, libido: ratings.libido,
      sleepQuality: ratings.sleepQuality, recovery: ratings.recovery,
      systolicBp: systolic ? Number(systolic) : null,
      diastolicBp: diastolic ? Number(diastolic) : null,
      symptoms, notes,
    });
    if (saved) {
      setRatings({ energy: null, mood: null, libido: null, sleepQuality: null, recovery: null });
      setSystolic(''); setDiastolic(''); setSymptoms([]); setNotes('');
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-syne text-base font-bold text-text-primary">{t('checkin.title')}</h2>
        <p className="mt-1 text-xs text-text-muted">{t('checkin.subtitle')}</p>
      </div>
      <form onSubmit={submit} className="space-y-6">
        <label className="block max-w-[220px] space-y-2">
          <span className="text-xs font-semibold text-text-muted">{t('checkin.date')}</span>
          <input type="date" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className={`${CONTROL_CLASS} w-full`} />
        </label>

        <div className="space-y-4">
          {RATING_FIELDS.map((field) => (
            <fieldset key={field.key} className="grid gap-2 sm:grid-cols-[150px_1fr] sm:items-center">
              <legend className="text-xs font-semibold text-text-primary">{t(`checkin.${field.translation}`)}</legend>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button key={value} type="button" aria-pressed={ratings[field.key] === value} onClick={() => setRatings((current) => ({ ...current, [field.key]: value }))} className={cn('h-9 rounded-input border text-xs font-bold transition-colors', ratings[field.key] === value ? 'border-brand-primary bg-brand-primary text-on-primary' : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted')}>{value}</button>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="flex justify-between pl-0 text-[10px] text-text-muted sm:pl-[158px]"><span>{t('checkin.scale_low')}</span><span>{t('checkin.scale_high')}</span></div>
        </div>

        <fieldset>
          <legend className="mb-3 text-xs font-semibold text-text-primary">{t('checkin.bp')}</legend>
          <div className="grid max-w-md grid-cols-2 gap-3">
            <label className="space-y-2"><span className="text-[11px] text-text-muted">{t('checkin.systolic')}</span><input type="number" min="60" max="260" value={systolic} onChange={(e) => setSystolic(e.target.value)} className={`${CONTROL_CLASS} w-full`} inputMode="numeric" /></label>
            <label className="space-y-2"><span className="text-[11px] text-text-muted">{t('checkin.diastolic')}</span><input type="number" min="30" max="160" value={diastolic} onChange={(e) => setDiastolic(e.target.value)} className={`${CONTROL_CLASS} w-full`} inputMode="numeric" /></label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-xs font-semibold text-text-primary">{t('checkin.symptoms')}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {HORMONE_SYMPTOMS.map((symptom) => (
              <label key={symptom} className={cn('flex min-h-10 items-center gap-3 rounded-input border px-3 py-2 text-xs transition-colors', symptoms.includes(symptom) ? 'border-brand-orange/50 bg-brand-orange/10 text-text-primary' : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted')}>
                <input type="checkbox" checked={symptoms.includes(symptom)} onChange={() => toggleSymptom(symptom)} className="h-4 w-4 accent-[var(--brand-orange)]" />
                {t(`checkin.symptom_${symptom}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-text-muted">{t('checkin.notes')}</span>
          <textarea maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('checkin.notes_placeholder')} className={`${CONTROL_CLASS} min-h-[84px] w-full resize-y py-3`} />
        </label>

        <button type="submit" disabled={submitting} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-input bg-brand-primary px-5 text-sm font-bold text-on-primary disabled:opacity-50 sm:w-auto">
          <Save size={16} />{submitting ? t('common.saving') : t('checkin.save')}
        </button>
      </form>
    </section>
  );
}
