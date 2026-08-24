'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';

export function ApproachEditor({ initial }: { initial: string }) {
  const t = useTranslations('doctor.marketplace.public_page.approach');
  const [text, setText] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch('/api/marketplace/approach', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ approach: text || null }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="apex-card p-4 space-y-2">
      <h2 className="text-sm font-semibold">{t('title')}</h2>
      <p className="text-xs text-text-muted">
        {t('description')}
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        maxLength={1500}
        placeholder={t('placeholder')}
        className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
      />
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-text-muted">{text.length}/1500</span>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="text-xs px-3 py-1.5 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50"
        >
          {saving ? t('saving') : saved ? t('saved') : t('save')}
        </button>
      </div>
    </section>
  );
}
