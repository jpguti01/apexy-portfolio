'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { LOCALE_LABELS, SUPPORTED_LOCALES, type Locale } from '@/i18n/config';
import { MEASUREMENT_SYSTEMS, type MeasurementSystem } from '@/lib/units/config';

type Props = {
  open: boolean;
  onClose: () => void;
  currentLocale: Locale;
  currentSystem: MeasurementSystem;
  onSystemChange?: (system: MeasurementSystem) => void;
};

const SYSTEM_LABEL_KEYS: Record<MeasurementSystem, 'metric' | 'imperial'> = {
  metric: 'metric',
  imperial: 'imperial',
};

function reloadDocumentAfterCookieWrite() {
  if (typeof window === 'undefined') return;
  window.setTimeout(() => {
    window.location.reload();
  }, 80);
}

export function LocaleModal({ open, onClose, currentLocale, currentSystem, onSystemChange }: Props) {
  const t = useTranslations('help.locale_modal');
  const dialogRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  const [pendingSystem, setPendingSystem] = useState<MeasurementSystem | null>(null);
  useFocusTrap(open, dialogRef, onClose);

  async function postPreference(
    body: { locale?: Locale; measurement_system?: MeasurementSystem },
    options: { reload?: boolean } = {},
  ) {
    const res = await fetch('/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    onClose();
    router.refresh();
    if (options.reload) reloadDocumentAfterCookieWrite();
  }

  async function selectLocale(locale: Locale) {
    if (locale === currentLocale || pendingLocale) return;
    setPendingLocale(locale);
    try {
      await postPreference({ locale }, { reload: true });
    } catch (err) {
      console.warn('Apex i18n: failed to set locale', err);
      setPendingLocale(null);
    }
  }

  async function selectSystem(system: MeasurementSystem) {
    if (system === currentSystem || pendingSystem) return;
    setPendingSystem(system);
    try {
      await postPreference({ measurement_system: system });
      onSystemChange?.(system);
    } catch (err) {
      console.warn('Apex units: failed to set system', err);
      setPendingSystem(null);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="locale-modal-title"
            className="material-bar w-full max-w-[420px] overflow-hidden rounded-2xl"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
              <h2 id="locale-modal-title" className="font-syne text-base font-semibold text-text-primary">
                {t('title')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('close')}
                className="apple-quiet-button flex h-8 w-8 items-center justify-center"
              >
                <X size={14} />
              </button>
            </header>

            <div role="radiogroup" aria-labelledby="locale-modal-title" className="py-2">
              {SUPPORTED_LOCALES.map((locale) => {
                const label = LOCALE_LABELS[locale];
                const isCurrent = locale === currentLocale;
                const isPending = pendingLocale === locale;
                return (
                  <button
                    key={locale}
                    type="button"
                    role="radio"
                    aria-checked={isCurrent}
                    aria-label={isPending ? t('applying', { language: label.native }) : label.native}
                    disabled={isPending}
                    onClick={() => selectLocale(locale)}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm transition-colors hover:bg-[var(--material-control)] disabled:opacity-50"
                  >
                    <span className="text-xl" aria-hidden>{label.flag}</span>
                    <span className="flex-1 text-text-primary">{label.native}</span>
                    {isCurrent && <Check size={14} className="text-brand-primary" aria-hidden />}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-[var(--color-border)] px-5 pt-3">
              <span className="font-syne text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
                {t('units_label')}
              </span>
            </div>
            <div role="radiogroup" aria-label={t('units_label')} className="py-2">
              {MEASUREMENT_SYSTEMS.map((system) => {
                const isCurrent = system === currentSystem;
                const isPending = pendingSystem === system;
                const systemLabel = t(SYSTEM_LABEL_KEYS[system]);
                return (
                  <button
                    key={system}
                    type="button"
                    role="radio"
                    aria-checked={isCurrent}
                    aria-label={systemLabel}
                    disabled={isPending}
                    onClick={() => selectSystem(system)}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm transition-colors hover:bg-[var(--material-control)] disabled:opacity-50"
                  >
                    <span className="flex-1 text-text-primary">{systemLabel}</span>
                    {isCurrent && <Check size={14} className="text-brand-primary" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
