'use client';

import { Info } from 'lucide-react';
import type { MacroTotals } from '@/lib/cockpit/macros';

type Props = {
  totals: MacroTotals | null;
  patientId: string;
};

const ROWS: Array<{ label: string; key: keyof MacroTotals; unit: string; color: string }> = [
  { label: 'Calorias',   key: 'kcal',   unit: 'kcal', color: 'bg-brand-primary' },
  { label: 'Proteína',   key: 'prot_g', unit: 'g',    color: 'bg-blue-400' },
  { label: 'Carboidrato', key: 'carb_g', unit: 'g',   color: 'bg-orange-400' },
  { label: 'Gordura',    key: 'fat_g',  unit: 'g',    color: 'bg-purple-400' },
];

export function MacrosTarget({ totals, patientId }: Props) {
  return (
    <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[9px] font-semibold text-text-muted/70 uppercase tracking-widest">— Macros · meta diária</h3>
        <span className="inline-flex items-center gap-1 text-[10px] text-text-muted/60" title="A adesão real usa os registros de refeição enviados pelo paciente.">
          <Info size={11} />Meta do plano
        </span>
      </div>

      {!totals ? (
        <div className="text-center py-6">
          <p className="text-xs text-text-muted">Sem plano nutricional ativo.</p>
          <a href={`/prescricoes?patient=${patientId}`} className="inline-block mt-2 text-xs text-brand-primary hover:underline">
            Criar plano alimentar →
          </a>
        </div>
      ) : (
        <ul className="space-y-3">
          {ROWS.map(row => {
            const v = totals[row.key];
            return (
              <li key={row.key}>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="text-text-primary">{row.label}</span>
                  <span className="text-text-muted tabular-nums">{Math.round(v)}{row.unit === 'kcal' ? '' : row.unit}</span>
                </div>
                <div className={`h-1.5 rounded-full ${row.color} opacity-80`} style={{ width: '100%' }} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
