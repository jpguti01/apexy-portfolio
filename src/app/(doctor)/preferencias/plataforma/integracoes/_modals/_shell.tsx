'use client';

import { X } from 'lucide-react';
import { useEffect } from 'react';

interface Props {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export function ModalShell({ title, subtitle, onClose, children, footer, size = 'md' }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`bg-surface border border-[var(--color-border)] rounded-card ${widths[size]} w-full my-8 flex flex-col max-h-[calc(100vh-4rem)]`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 p-5 border-b border-[var(--color-hairline)]">
          <div className="min-w-0">
            <h2 className="font-syne text-lg font-bold text-text-primary leading-tight">{title}</h2>
            {subtitle && <p className="text-[12px] text-text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="size-8 rounded-input grid place-items-center text-text-muted hover:text-text-primary hover:bg-[var(--material-control)] transition-colors shrink-0"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">{children}</div>
        {footer && (
          <footer className="flex justify-end gap-2 p-5 border-t border-[var(--color-hairline)]">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

export function CopyField({ value, label }: { value: string; label?: string }) {
  return (
    <div className="space-y-1.5">
      {label && <span className="label-eyebrow block">{label}</span>}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          readOnly
          onFocus={(e) => e.target.select()}
          className="flex-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-[12.5px] text-text-primary font-mono outline-none truncate"
        />
        <CopyButton value={value} />
      </div>
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          // ignore
        }
      }}
      className="btn-secondary px-3 py-2 text-xs whitespace-nowrap"
    >
      Copiar
    </button>
  );
}
