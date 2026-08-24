'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Loader2, Save, ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Initial {
  title: string;
  description: string;
  cover_url: string;
  tags: string[];
  status: 'draft' | 'published' | 'archived';
}

interface Props {
  id: string;
  initial: Initial;
}

export function RecipeEditClient({ id, initial }: Props) {
  const t = useTranslations('doctor.marketplace.edit_content.form');
  const router = useRouter();
  const [form, setForm] = useState<Initial>(initial);
  const [tagsInput, setTagsInput] = useState(initial.tags.join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function save() {
    setError(null);
    setSaving(true);
    setSuccess(false);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20);
      const payload: Record<string, unknown> = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        cover_url: form.cover_url.trim() || null,
        tags,
        status: form.status,
      };

      const res = await fetch(`/api/catalog/update/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t('errors.generic'));
      } else {
        setSuccess(true);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.network'));
    } finally {
      setSaving(false);
    }
  }

  const canSave = form.title.trim().length >= 3 && !saving;

  return (
    <div className="space-y-4">
      <Link
        href="/marketplace/conteudo?tab=receitas"
        className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-brand-primary"
      >
        <ArrowLeft className="size-3" /> {t('back')}
      </Link>

      <label className="block">
        <span className="text-xs uppercase tracking-wider text-text-muted">{t('labels.title')}</span>
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="inp mt-1 w-full"
          placeholder={t('placeholders.title')}
          maxLength={120}
        />
      </label>

      <label className="block">
        <span className="text-xs uppercase tracking-wider text-text-muted">{t('labels.description')}</span>
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={5}
          className="inp mt-1 w-full"
          placeholder={t('placeholders.description')}
          maxLength={5000}
        />
        <span className="text-[10px] text-text-muted">
          {form.description.length} / 5000 chars
        </span>
      </label>

      <label className="block">
        <span className="text-xs uppercase tracking-wider text-text-muted">{t('labels.cover_url')}</span>
        <input
          value={form.cover_url}
          onChange={(e) => setForm({ ...form, cover_url: e.target.value })}
          className="inp mt-1 w-full font-mono text-xs"
          placeholder="https://..."
        />
      </label>

      <label className="block">
        <span className="text-xs uppercase tracking-wider text-text-muted">{t('labels.tags')}</span>
        <input
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          className="inp mt-1 w-full"
          placeholder="hipertrofia, low-carb, vegano"
        />
      </label>

      <label className="block">
        <span className="text-xs uppercase tracking-wider text-text-muted">{t('labels.status')}</span>
        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value as Initial['status'] })}
          className="inp mt-1 w-full"
        >
          <option value="draft">{t('status.draft')}</option>
          <option value="published">{t('status.published')}</option>
          <option value="archived">{t('status.archived')}</option>
        </select>
      </label>

      {error && (
        <p className="inline-flex items-center gap-2 rounded-xl bg-red-400/10 border border-red-400/30 p-3 text-xs text-red-400">
          <AlertTriangle className="size-3.5" />
          {error}
        </p>
      )}

      {success && !error && (
        <p className="inline-flex items-center gap-2 rounded-xl bg-brand-primary/10 border border-brand-primary/30 p-3 text-xs text-brand-primary">
          <CheckCircle2 className="size-3.5" />
          {t('updated')}
        </p>
      )}

      <div className="flex gap-2">
        <Link
          href="/marketplace/conteudo?tab=receitas"
          className="flex-1 text-xs text-center text-text-muted border border-[var(--color-border)] rounded-input py-2.5"
        >
          {t('cancel')}
        </Link>
        <button
          onClick={save}
          disabled={!canSave}
          className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-brand-primary text-on-primary rounded-input py-2.5 disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
          {saving ? t('saving') : t('save_changes')}
        </button>
      </div>
    </div>
  );
}
