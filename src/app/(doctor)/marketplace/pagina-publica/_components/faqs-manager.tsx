'use client';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { DoctorFaq } from '@/lib/marketplace/faqs';
import { useTranslations } from 'next-intl';

interface Props {
  initial: DoctorFaq[];
}

interface FormState {
  id: string | null;
  question: string;
  answer: string;
}

const EMPTY: FormState = { id: null, question: '', answer: '' };

export function FaqsManager({ initial }: Props) {
  const t = useTranslations('doctor.marketplace.public_page.faqs');
  const [faqs, setFaqs] = useState<DoctorFaq[]>(initial);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startNew = () => { setForm(EMPTY); setEditing(true); setError(null); };
  const startEdit = (f: DoctorFaq) => {
    setForm({ id: f.id, question: f.question, answer: f.answer });
    setEditing(true);
    setError(null);
  };
  const cancel = () => { setForm(EMPTY); setEditing(false); setError(null); };

  const save = async () => {
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/marketplace/faqs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: form.id, question: form.question.trim(), answer: form.answer.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? t('errors.generic'));
        return;
      }
      const updated = json.faq as DoctorFaq;
      setFaqs((prev) => {
        const idx = prev.findIndex((p) => p.id === updated.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updated;
          return next;
        }
        return [...prev, updated];
      });
      cancel();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm(t('confirm_remove'))) return;
    const res = await fetch('/api/marketplace/faqs', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) setFaqs((prev) => prev.map((p) => p.id === id ? { ...p, is_active: false } : p));
  };

  return (
    <section className="apex-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">{t('title')}</h2>
          <p className="text-xs text-text-muted">{t('description')}</p>
        </div>
        {!editing && (
          <button type="button" onClick={startNew} className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-bg-app font-medium inline-flex items-center gap-1">
            <Plus size={12} /> {t('new_question')}
          </button>
        )}
      </div>

      {editing && (
        <div className="apex-card p-3 space-y-2 border-l-2 border-brand-primary">
          <input
            value={form.question}
            onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
            placeholder={t('placeholders.question')}
            maxLength={200}
            className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-2"
          />
          <textarea
            value={form.answer}
            onChange={(e) => setForm((f) => ({ ...f, answer: e.target.value }))}
            placeholder={t('placeholders.answer')}
            maxLength={1000}
            rows={4}
            className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-2"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={save} disabled={busy || form.question.trim().length < 5 || form.answer.trim().length < 10} className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50">
              {busy ? t('saving') : form.id ? t('save') : t('create')}
            </button>
            <button type="button" onClick={cancel} className="text-xs text-text-muted">{t('cancel')}</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {faqs.filter((f) => f.is_active).map((f) => (
          <div key={f.id} className="apex-card p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium flex-1">{f.question}</p>
              <div className="flex gap-1 flex-shrink-0">
                <button type="button" onClick={() => startEdit(f)} className="text-xs text-text-muted">{t('edit')}</button>
                <button type="button" onClick={() => remove(f.id)} className="text-xs text-red-400" title={t('remove')}>
                  <Trash2 size={10} />
                </button>
              </div>
            </div>
            <p className="text-xs text-text-muted mt-1 line-clamp-2">{f.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
