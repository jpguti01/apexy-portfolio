'use client';

type Payment = {
  id: string;
  amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  abacatepay_link: string | null;
  abacatepay_id?: string | null;
  appointments:
    | { id: string; type: string }
    | { id: string; type: string }[]
    | null;
};

type Props = {
  patientId: string;
  payments: Payment[];
};

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  pending:    { label: 'Pendente',  cls: 'bg-amber-500/10 text-amber-500 border-amber-500/30' },
  paid:       { label: 'Pago',      cls: 'bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30' },
  overdue:    { label: 'Atrasado',  cls: 'bg-red-500/10 text-red-500 border-red-500/30' },
  cancelled:  { label: 'Cancelado', cls: 'bg-[var(--material-control)] text-text-muted border-[var(--color-border)]' },
};

const TYPE_LABEL: Record<string, string> = {
  primeira_consulta: '1ª Consulta',
  retorno:           'Retorno',
  reagendamento:     'Reagendamento',
};

function fmtBRL(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function fmtDate(s: string): string {
  return new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function PagamentosSection({ payments }: Props) {
  if (payments.length === 0) {
    return (
      <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
        <p className="text-sm text-text-muted">Nenhum pagamento registrado para este paciente.</p>
      </div>
    );
  }

  const total = payments.filter(p => p.status === 'paid').reduce((a, p) => a + p.amount, 0);

  return (
    <div data-design="2.0" className="space-y-4">
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
        <p className="text-[9px] uppercase tracking-widest text-text-muted/70">Total pago (lifetime)</p>
        <p className="text-lg font-bold text-text-primary mt-1 tabular-nums">{fmtBRL(total)}</p>
      </div>

      <div className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-[var(--material-control)]">
            <tr className="text-text-muted/70">
              <th className="text-left p-3 font-medium">Data</th>
              <th className="text-left p-3 font-medium">Tipo</th>
              <th className="text-right p-3 font-medium">Valor</th>
              <th className="text-center p-3 font-medium">Status</th>
              <th className="text-right p-3 font-medium">Link</th>
            </tr>
          </thead>
          <tbody>
            {payments.map(p => {
              const s = STATUS_LABEL[p.status] ?? { label: p.status, cls: 'bg-[var(--material-control)] text-text-muted border-[var(--color-border)]' };
              const appt = Array.isArray(p.appointments) ? p.appointments[0] : p.appointments;
              const apptType = appt ? (TYPE_LABEL[appt.type] ?? appt.type) : '—';
              return (
                <tr key={p.id} className="border-t border-[var(--color-hairline)]">
                  <td className="p-3 text-text-primary">{fmtDate(p.created_at)}</td>
                  <td className="p-3 text-text-muted">{apptType}</td>
                  <td className="p-3 text-right text-text-primary tabular-nums">{fmtBRL(p.amount)}</td>
                  <td className="p-3 text-center">
                    <span className={`text-[9px] uppercase tracking-wider rounded-full border px-2 py-0.5 ${s.cls}`}>
                      {s.label}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {p.abacatepay_link
                      ? <a href={p.abacatepay_link} target="_blank" rel="noreferrer" className="text-brand-primary hover:underline">Link</a>
                      : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
