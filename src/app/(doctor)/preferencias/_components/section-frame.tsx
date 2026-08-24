import type { ReactNode } from 'react';

export interface SectionFrameProps {
  id?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function SectionFrame({ id, title, subtitle, actions, children }: SectionFrameProps) {
  return (
    <section id={id} className="space-y-5 scroll-mt-24">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <h2 className="font-syne text-[22px] font-bold text-text-primary leading-tight">{title}</h2>
          {subtitle && <p className="text-[13px] text-text-muted mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
