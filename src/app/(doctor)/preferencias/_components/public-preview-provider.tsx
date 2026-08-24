'use client';

import { createContext, useContext, useState, useCallback } from 'react';

export interface PublicPreviewState {
  name: string;
  photoUrl: string | null;
  coverImageUrl: string | null;
  coverPositionY: number;
  tagline: string | null;
  bio: string | null;
  city: string | null;
  yearsExperience: number | null;
  publicSlug: string | null;
  isListedInMarketplace: boolean;
  pricePrimeiraConsulta: number | null;
  tagSlugs: string[];
}

interface ContextValue {
  state: PublicPreviewState;
  patch: (p: Partial<PublicPreviewState>) => void;
}

const PublicPreviewContext = createContext<ContextValue | null>(null);

export function PublicPreviewProvider({
  initial,
  children,
}: {
  initial: PublicPreviewState;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<PublicPreviewState>(initial);
  const patch = useCallback((p: Partial<PublicPreviewState>) => {
    setState((prev) => ({ ...prev, ...p }));
  }, []);

  return (
    <PublicPreviewContext.Provider value={{ state, patch }}>
      {children}
    </PublicPreviewContext.Provider>
  );
}

export function usePublicPreview() {
  const ctx = useContext(PublicPreviewContext);
  if (!ctx) throw new Error('usePublicPreview deve ser usado dentro de <PublicPreviewProvider>');
  return ctx;
}
