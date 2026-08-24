'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface SaveContextValue {
  status: SaveStatus;
  errorMessage: string | null;
  savedAt: Date | null;
  setStatus: (s: SaveStatus, opts?: { error?: string; retry?: () => Promise<void> }) => void;
  retry: () => void;
}

const SaveContext = createContext<SaveContextValue | null>(null);

export function SaveProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatusState] = useState<SaveStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const retryRef = useRef<(() => Promise<void>) | null>(null);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setStatus: SaveContextValue['setStatus'] = useCallback((s, opts) => {
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    setStatusState(s);
    if (s === 'saving') {
      setErrorMessage(null);
    } else if (s === 'saved') {
      setSavedAt(new Date());
      fadeTimer.current = setTimeout(() => setStatusState('idle'), 2500);
    } else if (s === 'error') {
      setErrorMessage(opts?.error ?? 'Erro ao salvar');
      retryRef.current = opts?.retry ?? null;
    }
  }, []);

  const retry = useCallback(() => {
    if (retryRef.current) void retryRef.current();
  }, []);

  return (
    <SaveContext.Provider value={{ status, errorMessage, savedAt, setStatus, retry }}>
      {children}
    </SaveContext.Provider>
  );
}

export function useSaveStatus() {
  const ctx = useContext(SaveContext);
  if (!ctx) throw new Error('useSaveStatus deve ser usado dentro de <SaveProvider>');
  return ctx;
}
