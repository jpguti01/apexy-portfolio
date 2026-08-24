'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';

export type ApexMode = 'patient' | 'lead' | 'cfo' | 'autofill';

interface ModeOption {
  id: ApexMode;
  label: string;
  description: string;
  count?: number;
  available: boolean;
  rgb: string;
}

interface Props {
  currentMode: ApexMode | null;
  patientCount: number;
  leadCount: number;
  paymentCount: number;
  onChange: (mode: ApexMode) => void;
}

export function ModePill({ currentMode, patientCount, leadCount, paymentCount, onChange }: Props) {
  const t = useTranslations('apex');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const currentLabel = currentMode
    ? t(`modes.${currentMode}.label`)
    : 'Apex';
  const rgb = currentMode === 'patient' ? 'var(--color-primary-rgb)'
            : currentMode === 'lead' ? '245 158 11'
            : currentMode === 'cfo' ? '212 245 106'
            : currentMode === 'autofill' ? '168 85 247'
            : '100 116 139';

  const options: ModeOption[] = [
    { id: 'patient', label: t('modes.patient.label'), description: t('modes.patient.description'), count: patientCount, available: true, rgb: 'var(--color-primary-rgb)' },
    { id: 'lead', label: t('modes.lead.label'), description: t('modes.lead.description'), count: leadCount, available: true, rgb: '245 158 11' },
    { id: 'cfo', label: t('modes.cfo.label'), description: t('modes.cfo.description'), count: paymentCount, available: true, rgb: '212 245 106' },
    { id: 'autofill', label: t('modes.autofill.label'), description: t('modes.autofill.description'), available: true, rgb: '168 85 247' },
  ];

  return (
    <div ref={ref} className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 bg-surface border border-[var(--color-border)] rounded-full px-3 py-1 text-sm hover:border-[var(--color-border-mid)] transition-colors"
      >
        <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: `rgb(${rgb})` }} />
        <span className="font-semibold text-text-primary">{currentLabel}</span>
        <ChevronDown size={14} className="text-text-muted" />
      </button>

      {open && (
        <div role="menu" className="absolute z-50 mt-2 left-0 w-80 bg-surface border border-[var(--color-border)] rounded-card shadow-xl p-2">
          <p className="px-3 py-2 text-[10px] uppercase tracking-wider text-text-muted">{t('modes.header')}</p>
          {options.filter((o) => o.available).map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="menuitem"
              onClick={() => { onChange(opt.id); setOpen(false); }}
              className={`w-full flex items-start gap-2.5 px-3 py-2.5 rounded-input text-left hover:bg-[var(--material-card)] transition-colors ${currentMode === opt.id ? 'bg-[var(--material-card)]' : ''}`}
            >
              <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: `rgb(${opt.rgb})` }} />
              <span className="flex-1 min-w-0">
                <span className="flex items-center gap-2">
                  <span className="text-sm font-medium text-text-primary">{opt.label}</span>
                  {opt.count !== undefined && (
                    <span className="text-[11px] text-text-muted">{opt.count}</span>
                  )}
                </span>
                <span className="block text-[11.5px] text-text-muted leading-snug mt-0.5">{opt.description}</span>
              </span>
            </button>
          ))}

          {options.some((o) => !o.available) && (
            <>
              <div className="my-1 border-t border-[var(--color-border)]" />
              <p className="px-3 py-1 text-[10px] uppercase tracking-wider text-text-muted">{t('coming_soon')}</p>
              {options.filter((o) => !o.available).map((opt) => (
                <div key={opt.id} className="flex items-center gap-2 px-3 py-2 rounded-input opacity-40 cursor-not-allowed">
                  <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: `rgb(${opt.rgb})` }} />
                  <span className="flex-1 text-sm text-text-primary">{opt.label}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
