interface SeriesPoint {
  day: string;
  total: number;
  success: number;
  failure: number;
}

interface Props {
  series: SeriesPoint[];
  windowDays: number;
}

export function VolumeChartCard({ series, windowDays }: Props) {
  const max = Math.max(1, ...series.map((s) => s.total));
  const totalAll = series.reduce((a, s) => a + s.total, 0);
  const avgPerDay = series.length > 0 ? totalAll / series.length : 0;

  return (
    <section
      className="rounded-card border p-5"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <header className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Volume diário</h2>
          <p className="text-[11px] text-text-muted">
            Chamadas ao Apex IA por dia · {windowDays} dias · média {avgPerDay.toFixed(1)}/dia
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "rgb(212 245 106)" }} />
            <span className="text-text-muted">Sucesso</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "rgb(244 63 94)" }} />
            <span className="text-text-muted">Falha</span>
          </span>
        </div>
      </header>

      {/* Bar chart SVG inline (sem libs externas) */}
      <div className="h-40 flex items-end gap-[2px]">
        {series.map((s) => {
          const totalHeight = (s.total / max) * 100;
          const failureHeight = s.total > 0 ? (s.failure / s.total) * totalHeight : 0;
          const successHeight = totalHeight - failureHeight;
          return (
            <div
              key={s.day}
              className="flex-1 flex flex-col justify-end relative group"
              style={{ minWidth: "4px" }}
              title={`${s.day}: ${s.total} (${s.success} sucesso, ${s.failure} falha)`}
            >
              {failureHeight > 0 && (
                <div
                  style={{
                    height: `${failureHeight}%`,
                    background: "rgb(244 63 94 / 0.7)",
                    borderRadius: "1px 1px 0 0",
                  }}
                />
              )}
              {successHeight > 0 && (
                <div
                  style={{
                    height: `${successHeight}%`,
                    background: "rgb(212 245 106 / 0.7)",
                    borderRadius: failureHeight > 0 ? 0 : "1px 1px 0 0",
                  }}
                />
              )}
              {/* Tooltip on hover */}
              <div
                className="absolute -top-7 left-1/2 -translate-x-1/2 hidden group-hover:flex pointer-events-none text-[10px] bg-black/90 text-white px-1.5 py-0.5 rounded whitespace-nowrap z-10"
              >
                {s.total}
              </div>
            </div>
          );
        })}
      </div>

      {/* X axis labels — primeiro e último dia */}
      <div className="flex justify-between mt-2 text-[10px] text-text-muted/60">
        <span>{series[0]?.day ?? ""}</span>
        <span>{series[series.length - 1]?.day ?? ""}</span>
      </div>
    </section>
  );
}
