'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Calculator, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import {
  estimateMacroLead,
  type MacroLeadInput,
  type MacroLeadEstimate,
} from '@/lib/marketplace/presence-engine';

interface Props {
  doctorId: string;
  doctorName: string;
  mode?: 'preview' | 'capture';
}

type LeadStatus = 'idle' | 'loading' | 'success' | 'error';

const initialInput: MacroLeadInput = {
  sex: 'female',
  age: 29,
  weightKg: 68,
  heightCm: 168,
  activity: 'moderate',
  goal: 'hypertrophy',
};

export function MacroLeadWidget({ doctorId, doctorName, mode = 'capture' }: Props) {
  const t = useTranslations('doctor.marketplace.macro_widget');
  const locale = useLocale();
  const [input, setInput] = useState<MacroLeadInput>(initialInput);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState<LeadStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const estimate = useMemo(() => estimateMacroLead(input), [input]);
  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const activityOptions: Record<MacroLeadInput['activity'], string> = {
    sedentary: t('activities.sedentary'),
    light: t('activities.light'),
    moderate: t('activities.moderate'),
    high: t('activities.high'),
  };
  const goalOptions: Record<MacroLeadInput['goal'], string> = {
    fat_loss: t('goals.fat_loss'),
    hypertrophy: t('goals.hypertrophy'),
    performance: t('goals.performance'),
    health: t('goals.health'),
  };
  const sexOptions: Record<MacroLeadInput['sex'], string> = {
    female: t('sex.female'),
    male: t('sex.male'),
  };
  const summary = t('summary', {
    goal: goalOptions[input.goal],
    calories: numberFormatter.format(estimate.calories),
    protein: numberFormatter.format(estimate.proteinG),
    carbs: numberFormatter.format(estimate.carbsG),
    fat: numberFormatter.format(estimate.fatG),
    weight: numberFormatter.format(input.weightKg),
    height: numberFormatter.format(input.heightCm),
    age: numberFormatter.format(input.age),
  });

  const submit = async () => {
    setError(null);
    if (mode === 'preview') {
      setStatus('success');
      return;
    }
    if (name.trim().length < 2 || (!email.trim() && !whatsapp.trim())) {
      setError(t('errors.contact'));
      return;
    }

    setStatus('loading');
    try {
      const anonSessionId = getAnonSessionId();
      const res = await fetch(`/api/marketplace/specialists/${doctorId}/lead-magnet`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          whatsapp,
          city,
          anon_session_id: anonSessionId,
          macro_input: input,
          macro_estimate: estimate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? t('errors.send'));
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : t('errors.send'));
    }
  };

  return (
    <section className="apex-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">
            <Calculator size={12} /> {t('eyebrow')}
          </p>
          <h2 className="mt-2 font-syne text-xl font-extrabold text-text-primary">
            {t('title', { name: doctorName.split(' ')[0] })}
          </h2>
        </div>
        <span className="rounded-full border border-brand-primary/30 bg-brand-primary-soft-10 px-3 py-1 text-[10px] font-bold text-brand-primary">
          {t('badge')}
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <SelectField
          label={t('fields.goal')}
          value={input.goal}
          onChange={(value) => setInput((current) => ({ ...current, goal: value as MacroLeadInput['goal'] }))}
          options={goalOptions}
        />
        <SelectField
          label={t('fields.activity')}
          value={input.activity}
          onChange={(value) => setInput((current) => ({ ...current, activity: value as MacroLeadInput['activity'] }))}
          options={activityOptions}
        />
        <SelectField
          label={t('fields.sex')}
          value={input.sex}
          onChange={(value) => setInput((current) => ({ ...current, sex: value as MacroLeadInput['sex'] }))}
          options={sexOptions}
        />
        <NumberField label={t('fields.age')} value={input.age} onChange={(age) => setInput((current) => ({ ...current, age }))} />
        <NumberField label={t('fields.weight')} value={input.weightKg} onChange={(weightKg) => setInput((current) => ({ ...current, weightKg }))} />
        <NumberField label={t('fields.height')} value={input.heightCm} onChange={(heightCm) => setInput((current) => ({ ...current, heightCm }))} />
      </div>

      <MacroEstimate
        estimate={estimate}
        labels={{
          kcal: t('estimate.kcal'),
          protein: t('estimate.protein'),
          carbs: t('estimate.carbs'),
          fat: t('estimate.fat'),
        }}
        formatNumber={(value) => numberFormatter.format(value)}
      />

      {mode === 'capture' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <TextField label={t('fields.name')} value={name} onChange={setName} placeholder={t('placeholders.name')} />
          <TextField label={t('fields.city')} value={city} onChange={setCity} placeholder={t('placeholders.city')} />
          <TextField label={t('fields.email')} value={email} onChange={setEmail} placeholder={t('placeholders.email')} />
          <TextField label={t('fields.whatsapp')} value={whatsapp} onChange={setWhatsapp} placeholder={t('placeholders.whatsapp')} />
        </div>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
      {status === 'success' && (
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary">
          <CheckCircle2 size={14} />
          {mode === 'preview' ? t('success.preview') : t('success.capture')}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={status === 'loading'}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-primary px-4 py-2.5 text-sm font-semibold text-bg-app transition-opacity disabled:opacity-50"
      >
        {status === 'loading' ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
        {mode === 'preview' ? t('buttons.preview') : t('buttons.capture')}
      </button>

      <p className="text-[10px] leading-relaxed text-text-muted">
        {summary}
      </p>
    </section>
  );
}

function MacroEstimate({
  estimate,
  labels,
  formatNumber,
}: {
  estimate: MacroLeadEstimate;
  labels: Record<'kcal' | 'protein' | 'carbs' | 'fat', string>;
  formatNumber: (value: number) => string;
}) {
  const items = [
    { label: labels.kcal, value: formatNumber(estimate.calories) },
    { label: labels.protein, value: `${formatNumber(estimate.proteinG)}g` },
    { label: labels.carbs, value: `${formatNumber(estimate.carbsG)}g` },
    { label: labels.fat, value: `${formatNumber(estimate.fatG)}g` },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3">
          <p className="text-[9px] uppercase tracking-[0.12em] text-text-muted">{item.label}</p>
          <p className="mt-1 font-syne text-lg font-extrabold text-text-primary">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Record<string, string>;
}) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-[0.12em] text-text-muted">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
      >
        {Object.entries(options).map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-[0.12em] text-text-muted">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
      />
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-[0.12em] text-text-muted">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
      />
    </label>
  );
}

function getAnonSessionId(): string {
  if (typeof window === 'undefined') return 'anon-server';
  const key = 'apexy_macro_lead_session';
  const current = window.localStorage.getItem(key);
  if (current) return current;
  const next = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `anon-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.localStorage.setItem(key, next);
  return next;
}
