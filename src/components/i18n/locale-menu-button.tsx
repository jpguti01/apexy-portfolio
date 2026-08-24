'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Languages } from 'lucide-react';
import { HelpMenuItem } from '@/components/help/help-menu-item';
import { LocaleModal } from './locale-modal';
import { LOCALE_LABELS, isValidLocale, DEFAULT_LOCALE } from '@/i18n/config';
import { useUnits } from '@/lib/units/units-provider';

type Props = {
  onOpen?: () => void;
  onModalOpenChange?: (open: boolean) => void;
};

export function LocaleMenuButton({ onOpen, onModalOpenChange }: Props) {
  const t = useTranslations('help');
  const localeRaw = useLocale();
  const locale = isValidLocale(localeRaw) ? localeRaw : DEFAULT_LOCALE;
  const { system, setSystem } = useUnits();
  const [modalOpen, setModalOpen] = useState(false);
  const label = LOCALE_LABELS[locale].native.split(' ')[0]; // "Português" or "English"

  return (
    <>
      <HelpMenuItem
        icon={Languages}
        label={t('items.language')}
        trailing={label}
        onClick={() => {
          onModalOpenChange?.(true);
          onOpen?.();
          setModalOpen(true);
        }}
      />
      <LocaleModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          onModalOpenChange?.(false);
        }}
        currentLocale={locale}
        currentSystem={system}
        onSystemChange={setSystem}
      />
    </>
  );
}
