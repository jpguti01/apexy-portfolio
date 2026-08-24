'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useExplicitSave } from '../../_components/hooks/use-explicit-save';

interface Initial { primeira: number | null; retorno: number | null; reagendamento: number | null; }

export function PrecosForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [primeira, setPrimeira] = useState(initial.primeira);
  const [retorno, setRetorno] = useState(initial.retorno);
  const [reagendamento, setReagendamento] = useState(initial.reagendamento);

  const explicit = useExplicitSave({
    values: { primeira, retorno, reagendamento },
    initial,
    onSave: async (v) => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price_primeira_consulta: v.primeira,
          price_retorno: v.retorno,
          price_reagendamento: v.reagendamento,
        }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
      router.refresh();
    },
  });

  return (
    <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <PriceField label="Primeira consulta (R$)" id="primeira" value={primeira} onChange={setPrimeira} />
        <PriceField label="Retorno (R$)" value={retorno} onChange={setRetorno} />
        <PriceField label="Reagendamento (R$)" value={reagendamento} onChange={setReagendamento} />
      </div>

      {explicit.dirty && (
        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-hairline)]">
          <button
            onClick={() => {
              const s = explicit.discard();
              setPrimeira(s.primeira); setRetorno(s.retorno); setReagendamento(s.reagendamento);
            }}
            className="btn-secondary px-4 py-2 text-sm"
          >
            Descartar
          </button>
          <button
            onClick={() => void explicit.save()}
            className="btn-primary w-auto px-5 py-2 text-sm"
          >
            Salvar
          </button>
        </div>
      )}
    </section>
  );
}

function PriceField({
  label, id, value, onChange,
}: {
  label: string; id?: string; value: number | null; onChange: (v: number | null) => void;
}) {
  return (
    <label className="block" id={id}>
      <span className="label-eyebrow block mb-1.5">{label}</span>
      <div className="field-shell">
        <input
          type="number" step="0.01" min="0"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
          className="flex-1 bg-transparent outline-none text-sm text-text-primary"
        />
      </div>
    </label>
  );
}
