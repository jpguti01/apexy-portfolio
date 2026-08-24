'use client';

import Link from 'next/link';
import { FileText } from 'lucide-react';

type Plan = {
  id: string;
  title: string;
  valid_from: string;
  valid_until: string | null;
};

type Props = {
  patientId: string;
  plans: Plan[];
};

export function PlanoAlimentarSection({ patientId, plans }: Props) {
  const today = new Date().toISOString().split('T')[0];
  const active = plans.find(p => !p.valid_until || p.valid_until >= today);

  return (
    <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-syne font-bold text-text-primary">Plano alimentar</h3>
        <div className="flex items-center gap-2">
          {active && (
            <a
              href={`/api/prescricoes/${active.id}/pdf?type=nutrition`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs border border-[var(--color-border)] text-text-primary rounded-input px-3 py-1.5 hover:bg-[var(--material-card)] transition-colors"
              title="Baixar PDF branded do plano"
            >
              <FileText size={12} /> Baixar PDF
            </a>
          )}
          <Link href={`/prescricoes?patient=${patientId}${active ? `&import=${active.id}` : ''}`} className="text-xs bg-brand-primary text-on-primary rounded-input px-3 py-1.5 font-medium">
            {active ? 'Editar plano' : 'Criar plano'}
          </Link>
        </div>
      </div>

      {active ? (
        <div className="space-y-1">
          <p className="text-sm font-medium text-text-primary">{active.title}</p>
          <p className="text-xs text-text-muted">
            Vigência: {active.valid_from}{active.valid_until ? ` → ${active.valid_until}` : ' (sem fim)'}
          </p>
        </div>
      ) : (
        <p className="text-sm text-text-muted italic">Nenhum plano ativo. Crie um pra começar.</p>
      )}

      {plans.length > 1 && (
        <details className="text-xs">
          <summary className="text-text-muted cursor-pointer">Histórico ({plans.length - (active ? 1 : 0)} planos antigos)</summary>
          <ul className="mt-2 space-y-1">
            {plans.filter(p => p !== active).map(p => (
              <li key={p.id} className="text-text-muted">{p.title} <span className="text-text-muted/60">({p.valid_from})</span></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
