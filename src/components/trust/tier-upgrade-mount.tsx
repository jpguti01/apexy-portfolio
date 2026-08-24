'use client';
import { useEffect, useState } from 'react';
import { TierUpgradeModal } from './tier-upgrade-modal';
import type { Tier } from '@/lib/trust/types';

interface Props {
  tier: Tier;
  calculatedAt: string | null;
  celebrationShownAt: string | null;
}

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

export function TierUpgradeMount({ tier, calculatedAt, celebrationShownAt }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (tier === 'unranked' || !calculatedAt) return;
    const calcMs = new Date(calculatedAt).getTime();
    const shownMs = celebrationShownAt ? new Date(celebrationShownAt).getTime() : 0;
    const isRecent = Date.now() - calcMs < FORTY_EIGHT_HOURS_MS;
    const notYetShown = shownMs < calcMs;
    if (isRecent && notYetShown) setOpen(true);
  }, [tier, calculatedAt, celebrationShownAt]);

  const handleClose = async () => {
    setOpen(false);
    await fetch('/api/trust/celebration-shown', { method: 'POST' });
  };

  if (!open) return null;
  return <TierUpgradeModal tier={tier} calculatedAt={calculatedAt!} onClose={handleClose} />;
}
