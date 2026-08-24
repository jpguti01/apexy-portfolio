'use client';

import { Check, Loader2, AlertCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSaveStatus } from './save-provider';

export function SaveIndicator() {
  const t = useTranslations('doctor.settings.save');
  const locale = useLocale();
  const { status, savedAt, errorMessage, retry } = useSaveStatus();

  if (status === 'idle') return null;

  if (status === 'saving') {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs text-text-muted">
        <Loader2 size={12} className="animate-spin" />
        {t('saving')}
      </div>
    );
  }

  if (status === 'saved') {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs text-brand-primary animate-fade-in">
        <Check size={12} />
        {t('saved_at', { time: savedAt?.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) ?? '' })}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-danger">
      <AlertCircle size={12} />
      {errorMessage ?? t('error')}
      <button onClick={retry} className="underline ml-1">
        {t('retry')}
      </button>
    </div>
  );
}
