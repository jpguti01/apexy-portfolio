'use client';

import { useState } from 'react';
import { ChevronUp, ChevronDown, X } from 'lucide-react';
import { usePublicPreview } from './public-preview-provider';

export function PublicPreviewSticky() {
  const { state } = usePublicPreview();
  const [open, setOpen] = useState(false);
  const initial = (state.name?.[0] ?? '?').toUpperCase();

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="lg:hidden flex items-center justify-between gap-2 w-full bg-surface border border-[var(--color-border)] rounded-card px-3 py-2 mb-3"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="size-8 rounded-full overflow-hidden bg-[var(--material-control)] shrink-0">
            {state.photoUrl ? (

              <img src={state.photoUrl} alt="" className="size-full object-cover" />
            ) : (
              <div className="size-full grid place-items-center text-xs font-bold text-text-muted">
                {initial}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 text-left">
            <p className="text-[11px] uppercase tracking-wider text-text-faint">Preview</p>
            <p className="text-xs text-text-primary truncate">{state.tagline ?? state.name}</p>
          </div>
        </div>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/60 grid place-items-end" onClick={() => setOpen(false)}>
          <div
            className="w-full bg-surface border-t border-[var(--color-border)] rounded-t-card p-4 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-syne text-base font-bold">Como o paciente vê</h3>
              <button onClick={() => setOpen(false)} aria-label="Fechar">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-text-muted">{state.bio ?? '—'}</p>
          </div>
        </div>
      )}
    </>
  );
}
