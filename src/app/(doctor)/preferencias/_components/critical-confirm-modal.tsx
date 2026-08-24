'use client';

import { AlertTriangle, Loader2 } from 'lucide-react';
import { useEffect } from 'react';

export interface CriticalConfirmModalProps {
  open: boolean;
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  loading?: boolean;
  variant?: 'warning' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function CriticalConfirmModal({
  open, title, body, confirmLabel, cancelLabel = 'Cancelar',
  loading, variant = 'warning', onConfirm, onCancel,
}: CriticalConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm"
      onClick={loading ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="critical-confirm-title"
    >
      <div
        className="bg-surface border border-[var(--color-border)] rounded-card p-6 max-w-md w-[92vw] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className={variant === 'danger' ? 'text-danger' : 'text-amber-400'}>
            <AlertTriangle size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="critical-confirm-title" className="heading-card text-base mb-1">{title}</h3>
            <div className="text-sm text-text-muted">{body}</div>
          </div>
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <button
            onClick={onCancel}
            disabled={loading}
            className="btn-secondary px-4 py-2 text-sm"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={
              variant === 'danger'
                ? 'inline-flex items-center gap-2 px-4 py-2 text-sm rounded-input bg-danger text-white hover:opacity-90 disabled:opacity-50'
                : 'btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-2'
            }
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
