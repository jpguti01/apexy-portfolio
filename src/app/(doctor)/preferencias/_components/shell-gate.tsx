'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function PreferenciasShellGate({
  hero,
  sidebar,
  saveIndicator,
  children,
}: {
  hero: ReactNode;
  sidebar: ReactNode;
  saveIndicator: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const bare = pathname?.startsWith('/preferencias/plano') ?? false;

  if (bare) {
    return <div data-design="2.0">{children}</div>;
  }

  return (
    <div data-design="2.0" className="max-w-6xl mx-auto">
      {hero}
      <div className="flex gap-6">
        {sidebar}
        <main className="flex-1 min-w-0">
          <div className="flex justify-end mb-3 min-h-[18px]">{saveIndicator}</div>
          {children}
        </main>
      </div>
    </div>
  );
}
