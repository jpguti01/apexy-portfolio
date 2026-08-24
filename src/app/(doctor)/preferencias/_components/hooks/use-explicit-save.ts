'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSaveStatus } from '../save-provider';

interface UseExplicitSaveOpts<T> {
  values: T;
  initial: T;
  onSave: (values: T) => Promise<void>;
  onAfterSave?: () => void;
}

export function useExplicitSave<T>({
  values,
  initial,
  onSave,
  onAfterSave,
}: UseExplicitSaveOpts<T>) {
  const { setStatus } = useSaveStatus();
  const [savedSnapshot, setSavedSnapshot] = useState<T>(initial);
  const dirty = JSON.stringify(values) !== JSON.stringify(savedSnapshot);

  const save = useCallback(async () => {
    const snapshot = values;
    const flush = async () => {
      setStatus('saving');
      try {
        await onSave(snapshot);
        setSavedSnapshot(snapshot);
        setStatus('saved');
        onAfterSave?.();
      } catch (e) {
        setStatus('error', {
          error: e instanceof Error ? e.message : 'Erro ao salvar',
          retry: flush,
        });
      }
    };
    await flush();
  }, [values, onSave, onAfterSave, setStatus]);

  const discard = useCallback(() => {
    return savedSnapshot;
  }, [savedSnapshot]);

  // beforeunload warning quando dirty
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  // Cmd/Ctrl+S
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [dirty, save]);

  return { dirty, save, discard, savedSnapshot };
}
