import { ArrowUpRight, CheckCircle2, TrendingUp } from 'lucide-react';

interface PriceInputs {
  primeira: number | null;
  retorno: number | null;
  reagendamento: number | null;
}

interface Benchmark {
  key: keyof PriceInputs;
  label: string;
  value: number | null;
  low: number;
  healthy: number;
  premium: number;
}

function brl(value: number) {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

function statusFor(item: Benchmark) {
  const value = item.value;
  if (!value || value <= 0) {
    return {
      label: 'Definir valor',
      tone: 'text-text-muted border-[var(--color-border)] bg-[var(--material-control)]',
      advice: `Use ${brl(item.healthy)} como ponto de partida e ajuste pela sua demanda.`,
    };
  }
  if (value < item.low) {
    return {
      label: 'Abaixo da faixa',
      tone: 'text-amber-300 border-amber-400/30 bg-amber-400/10',
      advice: `Você está abaixo do piso sugerido. Teste subir para ${brl(item.low)}-${brl(item.healthy)}.`,
    };
  }
  if (value <= item.premium) {
    return {
      label: value >= item.healthy ? 'Faixa forte' : 'Faixa saudável',
      tone: 'text-brand-primary border-brand-primary/30 bg-brand-primary/10',
      advice: value >= item.healthy
        ? 'Boa faixa para atendimento com posicionamento premium e experiência bem entregue.'
        : `Há espaço para testar ${brl(item.healthy)} se sua agenda estiver acima de 70% ocupada.`,
    };
  }
  return {
    label: 'Premium alto',
    tone: 'text-purple-300 border-purple-400/30 bg-purple-400/10',
    advice: 'Preço alto pede prova social forte: avaliações, diferenciais claros e onboarding impecável.',
  };
}

function netAfterCommission(value: number | null) {
  if (!value || value <= 0) return null;
  return value * 0.85;
}

export function PriceBenchmarkCard({ initial }: { initial: PriceInputs }) {
  const items: Benchmark[] = [
    {
      key: 'primeira',
      label: 'Primeira consulta',
      value: initial.primeira,
      low: 160,
      healthy: 220,
      premium: 380,
    },
    {
      key: 'retorno',
      label: 'Retorno',
      value: initial.retorno,
      low: 110,
      healthy: 160,
      premium: 280,
    },
    {
      key: 'reagendamento',
      label: 'Reagendamento',
      value: initial.reagendamento,
      low: 50,
      healthy: 80,
      premium: 140,
    },
  ];

  const configured = items.filter((item) => item.value && item.value > 0);
  const avgTicket = configured.length
    ? configured.reduce((sum, item) => sum + Number(item.value ?? 0), 0) / configured.length
    : null;
  const firstNet = netAfterCommission(initial.primeira);
  const monthlyProjection = firstNet ? firstNet * 8 : null;

  return (
    <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-5">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp size={15} className="text-brand-primary" />
            <h3 className="heading-card text-sm">Benchmark de preços</h3>
          </div>
          <p className="text-[12px] text-text-muted mt-0.5">
            Leitura prática por faixa de valor, líquido após comissão e próximos ajustes recomendados.
          </p>
        </div>
        {avgTicket && (
          <div className="rounded-input border border-brand-primary/25 bg-brand-primary/10 px-3 py-2 text-right">
            <p className="text-[10px] uppercase tracking-wider text-text-muted">Ticket médio configurado</p>
            <p className="text-sm font-semibold text-text-primary">{brl(avgTicket)}</p>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {items.map((item) => {
          const status = statusFor(item);
          const net = netAfterCommission(item.value);
          return (
            <article key={item.key} className="rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-text-primary">{item.label}</p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Referência: {brl(item.low)}-{brl(item.premium)}
                  </p>
                </div>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${status.tone}`}>
                  {status.label}
                </span>
              </div>
              <p className="text-2xl font-bold text-text-primary mt-4 leading-none">
                {item.value && item.value > 0 ? brl(item.value) : 'Sem preço'}
              </p>
              <p className="text-[11px] text-text-muted mt-1">
                {net ? `${brl(net)} líquido estimado` : 'Defina o valor acima para calcular líquido.'}
              </p>
              <div className="mt-4 h-1.5 rounded-full bg-[var(--material-control)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-primary"
                  style={{ width: `${Math.min(100, Math.max(8, (((item.value ?? 0) || item.low) / item.premium) * 100))}%` }}
                />
              </div>
              <p className="text-[11px] text-text-muted mt-3 leading-relaxed">{status.advice}</p>
            </article>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] px-4 py-3">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 size={13} className="text-brand-primary" />
            <p className="text-sm font-medium text-text-primary">Regra de decisão</p>
          </div>
          <p className="text-[12px] text-text-muted leading-relaxed">
            Agenda cheia por 2 semanas seguidas: aumente 8%-12%. Muitos leads sem fechar: mantenha preço e melhore prova social no marketplace.
          </p>
        </div>
        <div className="rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] px-4 py-3">
          <div className="flex items-center gap-2 mb-1">
            <ArrowUpRight size={13} className="text-brand-primary" />
            <p className="text-sm font-medium text-text-primary">Projeção rápida</p>
          </div>
          <p className="text-[12px] text-text-muted leading-relaxed">
            {monthlyProjection
              ? `Com 8 primeiras consultas/mês, sua receita líquida estimada fica em ${brl(monthlyProjection)}.`
              : 'Defina o preço da primeira consulta para projetar receita líquida mensal.'}
          </p>
        </div>
      </div>
    </section>
  );
}
