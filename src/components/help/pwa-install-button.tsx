'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Smartphone } from 'lucide-react';
import { HelpMenuItem } from './help-menu-item';
import { PwaInstallInstructionsModal } from '@/components/pwa/pwa-install-instructions-modal';
import { usePwaInstall } from '@/hooks/use-pwa-install';

export function PwaInstallButton() {
  const t = useTranslations('help');
  const state = usePwaInstall();
  const [modalOpen, setModalOpen] = useState(false);

  if (state.status === 'unsupported') return null;

  if (state.status === 'installed') {
    return (
      <HelpMenuItem
        icon={CheckCircle2}
        label={t('items.app_installed')}
        trailing="✓"
        disabled
      />
    );
  }

  if (state.status === 'ios-instructions') {
    return (
      <>
        <HelpMenuItem
          icon={Smartphone}
          label={t('items.install_app')}
          onClick={() => setModalOpen(true)}
        />
        <PwaInstallInstructionsModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      </>
    );
  }

  // status === 'available'
  return (
    <HelpMenuItem
      icon={Smartphone}
      label={t('items.install_app')}
      onClick={() => {
        void state.install();
      }}
    />
  );
}
