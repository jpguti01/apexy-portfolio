"use client";

type MonthPoint = {
  month: string;
  paid: number;
  pending: number;
  label: string;
  projected?: boolean;
};

interface Props {
  data: MonthPoint[];
}

function formatBRL(v: number): string {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export function GanhosMonthlyChart({ data }: Props) {
  const maxValue = Math.max(1, ...data.map((d) => d.paid + d.pending));
  const BAR_WIDTH = 34;
  const BAR_GAP = 18;
  const CHART_HEIGHT = 160;
  const TOP_PAD = 22;
  const BOTTOM_PAD = 30;
  const CHART_WIDTH = data.length * (BAR_WIDTH + BAR_GAP) - BAR_GAP;
  let lastActualIndex = data.length - 1;
  while (lastActualIndex > 0 && data[lastActualIndex]?.projected) lastActualIndex -= 1;

  const linePoints = data
    .map((d, i) => {
      const total = d.paid + d.pending;
      if (i < lastActualIndex || total <= 0) return null;
      const x = i * (BAR_WIDTH + BAR_GAP) + BAR_WIDTH / 2;
      const y = TOP_PAD + CHART_HEIGHT - (total / maxValue) * CHART_HEIGHT;
      return `${x},${y}`;
    })
    .filter(Boolean)
    .join(" ");

  return (
    <section className="group/chart relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/80 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
      <div className="pointer-events-none absolute -left-28 -top-24 h-64 w-64 rounded-full bg-[rgb(var(--color-primary-rgb)/0.10)] blur-3xl opacity-80 transition-opacity duration-300 group-hover/chart:opacity-100" />

      <div className="relative mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">Fluxo de caixa mensal</h2>
          <p className="mt-0.5 text-[11px] text-text-muted">
            Histórico real + projeção recorrente dos próximos 3 meses
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 text-[10px]">
          <Legend color="bg-brand-primary" label="Recebido" />
          <Legend color="bg-[var(--brand-orange)]" label="Pendente" />
          <span className="flex items-center gap-1.5 text-text-muted">
            <span className="inline-block h-2 w-4 rounded-full border border-dashed border-[rgb(var(--color-primary-rgb)/0.55)]" />
            Projetado
          </span>
        </div>
      </div>

      <div className="relative overflow-x-auto pb-1">
        <svg width={CHART_WIDTH} height={CHART_HEIGHT + TOP_PAD + BOTTOM_PAD} className="block overflow-visible">
          <defs>
            <linearGradient id="paidGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--color-primary-rgb))" />
              <stop offset="100%" stopColor="rgb(var(--color-primary-rgb))" stopOpacity="0.48" />
            </linearGradient>
            <linearGradient id="pendingGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-orange)" />
              <stop offset="100%" stopColor="var(--brand-orange)" stopOpacity="0.42" />
            </linearGradient>
            <linearGradient id="projectionGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--color-primary-rgb))" stopOpacity="0.30" />
              <stop offset="100%" stopColor="rgb(var(--color-primary-rgb))" stopOpacity="0.06" />
            </linearGradient>
            <filter id="barGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((pct) => {
            const y = TOP_PAD + CHART_HEIGHT * (1 - pct);
            return <line key={pct} x1={0} y1={y} x2={CHART_WIDTH} y2={y} stroke="var(--color-hairline)" strokeWidth={1} strokeDasharray="4 8" />;
          })}

          {linePoints && (
            <polyline
              points={linePoints}
              fill="none"
              stroke="rgb(var(--color-primary-rgb))"
              strokeWidth={2}
              strokeDasharray="5 7"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.72}
            />
          )}

          {data.map((d, i) => {
            const x = i * (BAR_WIDTH + BAR_GAP);
            const total = d.paid + d.pending;
            const paidHeight = (d.paid / maxValue) * CHART_HEIGHT;
            const pendingHeight = (d.pending / maxValue) * CHART_HEIGHT;
            const paidY = TOP_PAD + CHART_HEIGHT - paidHeight;
            const pendingY = paidY - pendingHeight;
            const projectedHeight = (total / maxValue) * CHART_HEIGHT;
            const projectedY = TOP_PAD + CHART_HEIGHT - projectedHeight;

            return (
              <g key={`${d.label}-${i}`} className="opacity-85 transition-opacity duration-200 hover:opacity-100">
                {d.projected ? (
                  <rect
                    x={x}
                    y={projectedY}
                    width={BAR_WIDTH}
                    height={Math.max(4, projectedHeight)}
                    rx={9}
                    fill="url(#projectionGradient)"
                    stroke="rgb(var(--color-primary-rgb) / 0.48)"
                    strokeDasharray="4 4"
                    filter="url(#barGlow)"
                  >
                    <title>{`${d.label}\nProjetado: R$ ${formatBRL(total)}`}</title>
                  </rect>
                ) : (
                  <>
                    {pendingHeight > 0 && (
                      <rect x={x} y={pendingY} width={BAR_WIDTH} height={pendingHeight} rx={7} fill="url(#pendingGradient)" opacity={0.86}>
                        <title>{`${d.label}\nPendente: R$ ${formatBRL(d.pending)}`}</title>
                      </rect>
                    )}
                    {paidHeight > 0 && (
                      <rect x={x} y={paidY} width={BAR_WIDTH} height={paidHeight} rx={7} fill="url(#paidGradient)" filter="url(#barGlow)">
                        <title>{`${d.label}\nRecebido: R$ ${formatBRL(d.paid)}`}</title>
                      </rect>
                    )}
                  </>
                )}

                {total > 0 && (
                  <text x={x + BAR_WIDTH / 2} y={(d.projected ? projectedY : pendingY) > TOP_PAD + 10 ? (d.projected ? projectedY : pendingY) - 6 : TOP_PAD + 10} fontSize={9} textAnchor="middle" fill="#94A3B8" fontWeight={700}>
                    {total >= 1000 ? `${(total / 1000).toFixed(1)}k` : total.toFixed(0)}
                  </text>
                )}
                <text x={x + BAR_WIDTH / 2} y={TOP_PAD + CHART_HEIGHT + 18} fontSize={10} textAnchor="middle" fill={d.projected ? "rgb(var(--color-primary-rgb))" : "#64748B"} fontWeight={d.projected ? 700 : 500}>
                  {d.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-text-muted">
      <span className={`inline-block h-2 w-2 rounded-sm ${color}`} />
      {label}
    </span>
  );
}
