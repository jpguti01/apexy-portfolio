'use client';
import { useState } from 'react';
import { Plus, Trash2, Star } from 'lucide-react';
import type { DoctorPlan } from '@/lib/marketplace/plans';
import { useTranslations } from 'next-intl';

interface Props {
  initial: DoctorPlan[];
}

interface FormState {
  id: string | null;
  title: string;
  description: string;
  price_brl: string;
  duration_min: string;
  is_featured: boolean;
}

const EMPTY_FORM: FormState = {
  id: null,
  title: '',
  description: '',
  price_brl: '',
  duration_min: '',
  is_featured: false,
};

export function PlansManager({ initial }: Props) {
  const t = useTranslations('doctor.marketplace.public_page.plans');
  const [plans, setPlans] = useState<DoctorPlan[]>(initial);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startNew = () => { setForm(EMPTY_FORM); setEditing(true); setError(null); };
  const startEdit = (p: DoctorPlan) => {
    setForm({
      id: p.id,
      title: p.title,
      description: p.description ?? '',
      price_brl: (p.price_brl_cents / 100).toString(),
      duration_min: p.duration_min?.toString() ?? '',
      is_featured: p.is_featured,
    });
    setEditing(true);
    setError(null);
  };

  const cancel = () => { setForm(EMPTY_FORM); setEditing(false); setError(null); };

  const save = async () => {
    setBusy(true); setError(null);
    try {
      const priceCents = Math.round(parseFloat(form.price_brl.replace(',', '.')) * 100);
      if (!Number.isFinite(priceCents) || priceCents < 0) {
        setError(t('errors.invalid_price'));
        return;
      }
      const res = await fetch('/api/marketplace/plans', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          id: form.id,
          title: form.title.trim(),
          description: form.description.trim() || null,
          price_brl_cents: priceCents,
          duration_min: form.duration_min ? parseInt(form.duration_min, 10) : null,
          is_featured: form.is_featured,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? t('errors.generic'));
        return;
      }
      const updated = json.plan as DoctorPlan;
      setPlans((prev) => {
        const idx = prev.findIndex((p) => p.id === updated.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updated;
          return next;
        }
        return [...prev, updated];
      });
      cancel();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errors.failure'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm(t('confirm_deactivate'))) return;
    const res = await fetch('/api/marketplace/plans', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setPlans((prev) => prev.map((p) => p.id === id ? { ...p, is_active: false } : p));
    }
  };

  return (
    <section className="apex-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">{t('title')}</h2>
          <p className="text-xs text-text-muted">{t('description')}</p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={startNew}
            className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-bg-app font-medium inline-flex items-center gap-1"
          >
            <Plus size={12} /> {t('new_plan')}
          </button>
        )}
      </div>

      {editing && (
        <div className="apex-card p-3 space-y-2 border-l-2 border-brand-primary">
          <input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder={t('placeholders.title')}
            maxLength={80}
            className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-2"
          />
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder={t('placeholders.description')}
            maxLength={400}
            rows={3}
            className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-2"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={form.price_brl}
              onChange={(e) => setForm((f) => ({ ...f, price_brl: e.target.value }))}
              placeholder={t('placeholders.price')}
              inputMode="decimal"
              className="text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-2"
            />
            <input
              value={form.duration_min}
              onChange={(e) => setForm((f) => ({ ...f, duration_min: e.target.value }))}
              placeholder={t('placeholders.duration')}
              inputMode="numeric"
              className="text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-2"
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))}
            />
            <Star size={12} className="text-brand-primary" /> {t('featured')}
          </label>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy || !form.title.trim() || !form.price_brl}
              className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50"
            >
              {busy ? t('saving') : form.id ? t('save_changes') : t('create_plan')}
            </button>
            <button type="button" onClick={cancel} className="text-xs text-text-muted">{t('cancel')}</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {plans.filter((p) => p.is_active).length === 0 && !editing && (
          <p className="text-xs text-text-muted">{t('empty')}</p>
        )}
        {plans.filter((p) => p.is_active).map((p) => (
          <div key={p.id} className="apex-card p-3 flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate inline-flex items-center gap-1">
                {p.is_featured && <Star size={11} className="text-brand-primary flex-shrink-0" />}
                {p.title}
              </p>
              <p className="text-[10px] text-text-muted">
                R$ {(p.price_brl_cents / 100).toFixed(2).replace('.', ',')}
                {p.duration_min ? ` · ${p.duration_min} min` : ''}
              </p>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <button
                type="button"
                onClick={() => startEdit(p)}
                className="text-xs text-text-muted hover:text-text-primary px-2"
              >
                {t('edit')}
              </button>
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-0.5"
                title={t('deactivate')}
              >
                <Trash2 size={10} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
