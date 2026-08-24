'use client';

import { useCallback, useState } from 'react';
import { useSaveStatus } from '../save-provider';
import type { CriticalConfirmModalProps } from '../critical-confirm-modal';
import { track } from '@/lib/analytics/track';

interface UseCriticalActionOpts {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  variant?: 'warning' | 'danger';
  onConfirm: () => Promise<void>;
  actionKey?: string;
}

export function useCriticalAction(opts: UseCriticalActionOpts) {
  const { setStatus } = useSaveStatus();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const trigger = useCallback(() => setOpen(true), []);
  const cancel = useCallback(() => setOpen(false), []);

  const confirm = useCallback(async () => {
    setLoading(true);
    setStatus('saving');
    try {
      await opts.onConfirm();
      if (opts.actionKey) {
        track({ type: 'settings_critical_action_confirmed', action_key: opts.actionKey });
      }
      setStatus('saved');
      setOpen(false);
    } catch (e) {
      setStatus('error', { error: e instanceof Error ? e.message : 'Erro' });
    } finally {
      setLoading(false);
    }
  }, [opts, setStatus]);

  const modalProps: CriticalConfirmModalProps = {
    open,
    title: opts.title,
    body: opts.body,
    confirmLabel: opts.confirmLabel,
    variant: opts.variant,
    loading,
    onConfirm: confirm,
    onCancel: cancel,
  };

  return { trigger, modalProps };
}
