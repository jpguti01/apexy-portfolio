'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Flag, X } from 'lucide-react';

interface Props {
  reviewId: string;
  onClose: () => void;
  onReported?: () => void;
}

export function ReportReviewModal({ reviewId, onClose, onReported }: Props) {
  const t = useTranslations('doctor.marketplace.report_review');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (reason.trim().length < 10) {
      setError(t('errors.min_reason'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/reviews/${reviewId}/report`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? t('errors.send'));
      }
      onReported?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errors.send'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="apex-card w-full max-w-md p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <Flag size={14} /> {t('title')}
          </h2>
          <button onClick={onClose} className="text-text-muted" aria-label={t('close')}>
            <X size={16} />
          </button>
        </div>
        <p className="text-xs text-text-muted">
          {t('description')}
        </p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('placeholder')}
          rows={4}
          maxLength={500}
          className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
        />
        <p className="text-[10px] text-text-muted">{reason.length}/500</p>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="text-sm text-text-muted px-3">
            {t('cancel')}
          </button>
          <button
            onClick={submit}
            disabled={busy || reason.trim().length < 10}
            className="flex-1 text-sm py-2 rounded-full bg-red-500 text-white font-medium disabled:opacity-50"
          >
            {busy ? t('sending') : t('submit')}
          </button>
        </div>
      </div>
    </div>
  );
}
