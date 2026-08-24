'use client';

import { useEffect, useRef } from 'react';
import { useSaveStatus } from '../save-provider';

interface UseAutoSaveOpts<T> {
  value: T;
  initial: T;
  delay?: number;
  onSave: (value: T) => Promise<void>;
  enabled?: boolean;
}

export function useAutoSave<T>({
  value,
  initial,
  delay = 800,
  onSave,
  enabled = true,
}: UseAutoSaveOpts<T>) {
  const { setStatus } = useSaveStatus();
  const lastSaved = useRef<T>(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (Object.is(value, lastSaved.current)) return;
    if (JSON.stringify(value) === JSON.stringify(lastSaved.current)) return;

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const snapshot = value;
      const flush = async () => {
        setStatus('saving');
        try {
          await onSave(snapshot);
          lastSaved.current = snapshot;
          setStatus('saved');
        } catch (e) {
          setStatus('error', {
            error: e instanceof Error ? e.message : 'Erro ao salvar',
            retry: flush,
          });
        }
      };
      void flush();
    }, delay);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [value, delay, enabled, onSave, setStatus]);

  // Flush no unmount se houver pending
  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        if (JSON.stringify(value) !== JSON.stringify(lastSaved.current)) {
          void onSave(value);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
