'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, ReferenceDot } from 'recharts';
import { ChevronDown } from 'lucide-react';
import type { Tables } from '@/types/database';

type Period = '7d' | '30d' | '90d' | '12m';
type Metric = 'weight_kg' | 'muscle_mass_kg' | 'body_fat_pct';
type ChartPoint = {
  date: string;
  time: number;
  value: number;
  previousValue: number | null;
  previousDate: string | null;
};

const PERIOD_DAYS: Record<Period, number> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 };
const METRIC_LABEL: Record<Metric, { label: string; unit: string }> = {
  weight_kg:      { label: 'Peso',    unit: 'kg' },
  muscle_mass_kg: { label: 'MMC',     unit: 'kg' },
  body_fat_pct:   { label: 'Gordura', unit: '%' },
};
const DAY_MS = 24 * 60 * 60 * 1000;
const CHART_FONT = 'var(--font-inter), Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

function dateToTime(date: string) {
  return new Date(`${date}T12:00:00`).getTime();
}

function compactDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });
}

function longDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

function formatValue(value: number, unit = '') {
  const digits = Math.abs(value) >= 100 || Number.isInteger(value) ? 0 : 1;
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}${unit ? ` ${unit}` : ''}`;
}

function buildTimeTicks(start: number, end: number, period: Period) {
  const count = period === '7d' ? 4 : period === '30d' ? 5 : 6;
  if (end <= start) return [start];
  return Array.from({ length: count }, (_, index) => {
    const ratio = index / (count - 1);
    return start + (end - start) * ratio;
  });
}

function paddedDomain(points: ChartPoint[]): [number, number] {
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;
  const pad = range === 0 ? Math.max(Math.abs(max) * 0.02, 0.6) : Math.max(range * 0.18, 0.4);
  return [
    Number((min - pad).toFixed(1)),
    Number((max + pad).toFixed(1)),
  ];
}

type Props = {
  bodyComps: Array<Tables<'body_compositions'>>;
  checkins: Array<{ date: string; weight_kg: number | null }>;
};

export function BodyComposition({ bodyComps, checkins }: Props) {
  const [period, setPeriod] = useState<Period>('90d');
  const [metric, setMetric] = useState<Metric>('weight_kg');
  const [metricOpen, setMetricOpen] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<ChartPoint | null>(null);
  const metricRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!metricOpen) return;
    function onDocClick(e: MouseEvent) {
      if (metricRef.current && e.target instanceof Node && !metricRef.current.contains(e.target)) {
        setMetricOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [metricOpen]);

  useEffect(() => {
    setSelectedPoint(null);
  }, [metric, period]);

  const series = useMemo(() => {
    const cutoff = Date.now() - PERIOD_DAYS[period] * DAY_MS;
    const map = new Map<string, number>();

    if (metric === 'weight_kg') {
      for (const b of bodyComps) {
        if (b.weight_kg == null) continue;
        if (new Date(b.recorded_at).getTime() < cutoff) continue;
        const date = b.recorded_at.split('T')[0];
        if (!map.has(date)) map.set(date, b.weight_kg);
      }
      for (const c of checkins) {
        if (c.weight_kg == null) continue;
        if (dateToTime(c.date) < cutoff) continue;
        if (!map.has(c.date)) map.set(c.date, c.weight_kg);
      }
    } else {
      for (const b of bodyComps) {
        const v = b[metric];
        if (v == null) continue;
        if (new Date(b.recorded_at).getTime() < cutoff) continue;
        const date = b.recorded_at.split('T')[0];
        if (!map.has(date)) map.set(date, v as number);
      }
    }

    return [...map.entries()]
      .sort(([a], [z]) => a.localeCompare(z))
      .map(([date, value], index, all): ChartPoint => {
        const previous = index > 0 ? all[index - 1] : null;
        return {
          date,
          time: dateToTime(date),
          value,
          previousValue: previous?.[1] ?? null,
          previousDate: previous?.[0] ?? null,
        };
      });
  }, [bodyComps, checkins, metric, period]);

  const kpis = useMemo(() => {
    const cutoff = Date.now() - PERIOD_DAYS[period] * DAY_MS;
    const inPeriod = [...bodyComps]
      .filter((b) => new Date(b.recorded_at).getTime() >= cutoff)
      .sort((a, z) => a.recorded_at.localeCompare(z.recorded_at));
    const latest = inPeriod[inPeriod.length - 1] ?? bodyComps[0] ?? null;
    const baseline = inPeriod[0] ?? null;
    const delta = (a: number | null | undefined, b: number | null | undefined) =>
      (a == null || b == null || latest === baseline) ? null : (a - b);
    return [
      { label: 'Peso',    unit: 'kg', val: latest?.weight_kg ?? null,
        d: delta(latest?.weight_kg ?? null, baseline?.weight_kg ?? null) },
      { label: 'MMC',     unit: 'kg', val: latest?.muscle_mass_kg ?? null,
        d: delta(latest?.muscle_mass_kg ?? null, baseline?.muscle_mass_kg ?? null) },
      { label: 'Gordura', unit: '%',  val: latest?.body_fat_pct ?? null,
        d: delta(latest?.body_fat_pct ?? null, baseline?.body_fat_pct ?? null) },
    ];
  }, [bodyComps, period]);

  const meta = METRIC_LABEL[metric];
  const domainStart = dateToTime(new Date(Date.now() - PERIOD_DAYS[period] * DAY_MS).toISOString().split('T')[0]);
  const domainEnd = dateToTime(new Date().toISOString().split('T')[0]);
  const timeTicks = buildTimeTicks(domainStart, domainEnd, period);
  const yDomain = series.length > 0 ? paddedDomain(series) : undefined;
  const latestPoint = series[series.length - 1] ?? null;
  const firstPoint = series[0] ?? null;
  const chartDelta =
    latestPoint && firstPoint && latestPoint !== firstPoint
      ? latestPoint.value - firstPoint.value
      : null;
  const average =
    series.length > 0
      ? series.reduce((sum, point) => sum + point.value, 0) / series.length
      : null;
  const showDots = series.length <= 24;

  return (
    <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <h3 className="text-[10px] font-semibold text-text-muted/75 uppercase tracking-[0.08em]">— Composição corporal</h3>
        <div className="flex items-center gap-1.5 text-[10px] font-medium">
          {(['7d', '30d', '90d', '12m'] as Period[]).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-2.5 py-1 rounded-full tabular-nums transition-colors ${period === p ? 'bg-brand-primary text-on-primary' : 'text-text-muted hover:text-text-primary'}`}>{p}</button>
          ))}
          <span className="w-px h-3 bg-[var(--color-border)] mx-1" />
          <div ref={metricRef} className="relative">
            <button
              type="button"
              onClick={() => setMetricOpen(o => !o)}
              className="flex items-center gap-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded px-2.5 py-1 text-text-primary hover:border-[var(--color-border-mid)]"
              aria-haspopup="listbox"
              aria-expanded={metricOpen}
            >
              {METRIC_LABEL[metric].label}
              <ChevronDown size={10} className={`transition-transform ${metricOpen ? 'rotate-180' : ''}`} />
            </button>
            {metricOpen && (
              <ul
                role="listbox"
                className="absolute right-0 top-full mt-1 z-20 min-w-[110px] bg-surface border border-[var(--color-border-mid)] rounded shadow-lg overflow-hidden"
              >
                {(Object.entries(METRIC_LABEL) as [Metric, typeof METRIC_LABEL[Metric]][]).map(([k, v]) => {
                  const isSelected = metric === k;
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        onClick={() => { setMetric(k); setMetricOpen(false); }}
                        role="option"
                        aria-selected={isSelected}
                        className={`w-full text-left px-3 py-1.5 text-[10px] ${
                          isSelected
                            ? 'bg-brand-primary text-on-primary'
                            : 'text-text-primary hover:bg-[var(--material-control)]'
                        }`}
                      >
                        {v.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {series.length < 2 ? (
        <div className="h-[180px] flex items-center justify-center text-xs text-text-muted">
          Pelo menos 2 medições no período pra ver tendência.
        </div>
      ) : (
        <div className="h-[180px] [&_.recharts-surface]:outline-none [&_.recharts-surface:focus]:outline-none [&_.recharts-wrapper]:outline-none">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={series}
              margin={{ top: 8, right: 8, bottom: 8, left: 0 }}
              accessibilityLayer={false}
              onClick={(state) => {
                const point = (state as { activePayload?: Array<{ payload?: ChartPoint }> } | null)
                  ?.activePayload?.[0]?.payload;
                setSelectedPoint(point ?? null);
              }}
            >
              <defs>
                <linearGradient id="bodyCompFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--color-border)"
                strokeDasharray="3 5"
                opacity={0.35}
              />
              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={[domainStart, domainEnd]}
                ticks={timeTicks}
                tick={{ fontSize: 10, fill: 'var(--color-muted)', fontFamily: CHART_FONT }}
                tickFormatter={(time: number) => {
                  return compactDate(new Date(time).toISOString().split('T')[0]);
                }}
                minTickGap={22}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={yDomain}
                tick={{ fontSize: 10, fill: 'var(--color-muted)', fontFamily: CHART_FONT }}
                tickFormatter={(value: number) => formatValue(value)}
                width={38}
                axisLine={false}
                tickLine={false}
              />
              {latestPoint && (
                <ReferenceLine
                  x={latestPoint.time}
                  stroke="var(--color-border-mid)"
                  strokeDasharray="3 4"
                  strokeOpacity={0.55}
                />
              )}
              {selectedPoint && (
                <ReferenceDot
                  x={selectedPoint.time}
                  y={selectedPoint.value}
                  r={5}
                  fill="var(--color-bg2)"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  ifOverflow="visible"
                />
              )}
              <Tooltip
                content={<BodyCompositionTooltip meta={meta} />}
                contentStyle={{
                  backgroundColor: 'var(--color-bg2)',
                  border: '1px solid var(--color-border-mid)',
                  borderRadius: 8,
                  fontSize: 11,
                  padding: '6px 10px',
                  color: 'var(--color-text)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                }}
                labelStyle={{ color: 'var(--color-muted)', marginBottom: 2, fontSize: 10 }}
                itemStyle={{ color: 'var(--color-text)', padding: 0 }}
                cursor={{ stroke: 'var(--color-border-mid)', strokeWidth: 1, strokeDasharray: '3 3' }}
              />
              <Area
                type="linear"
                dataKey="value"
                stroke="var(--color-primary)"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="url(#bodyCompFill)"
                dot={showDots ? { r: 2.8, fill: 'var(--color-bg2)', stroke: 'var(--color-primary)', strokeWidth: 1.7 } : false}
                activeDot={{ r: 4.5, fill: 'var(--color-primary)', stroke: 'var(--color-bg2)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {selectedPoint && <SelectedPointCard point={selectedPoint} meta={meta} />}

      {series.length >= 2 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-[10px]">
          <ChartSummaryItem label="Último" value={latestPoint ? formatValue(latestPoint.value, meta.unit) : '—'} />
          <ChartSummaryItem
            label="Variação"
            value={chartDelta != null ? `${chartDelta > 0 ? '+' : ''}${formatValue(chartDelta, meta.unit)}` : '—'}
            tone={chartDelta == null ? 'neutral' : chartDelta > 0 ? 'up' : chartDelta < 0 ? 'down' : 'neutral'}
          />
          <ChartSummaryItem label="Média" value={average != null ? formatValue(average, meta.unit) : '—'} />
          <ChartSummaryItem label="Medições" value={`${series.length}`} />
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-[var(--color-hairline)]">
        {kpis.map(k => (
          <div key={k.label} className="text-center">
            <p className="text-[9px] uppercase tracking-widest text-text-muted/70">{k.label}</p>
            <p className="text-sm font-bold text-text-primary tabular-nums mt-0.5">
              {k.val ?? '—'}
              {k.val != null && <span className="text-[9px] text-text-muted ml-0.5">{k.unit}</span>}
            </p>
            {k.d !== null && <p className={`text-[9px] ${k.d < 0 ? 'text-brand-primary' : k.d > 0 ? 'text-amber-500' : 'text-text-muted'}`}>
              {k.d > 0 ? '+' : ''}{k.d.toFixed(1)}
            </p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartSummaryItem({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'up' | 'down';
}) {
  const toneClass =
    tone === 'up'
      ? 'text-amber-500'
      : tone === 'down'
        ? 'text-brand-primary'
        : 'text-text-primary';

  return (
    <div className="min-w-0">
      <p className="uppercase tracking-[0.08em] text-text-muted/70">{label}</p>
      <p className={`mt-0.5 truncate text-xs font-semibold tabular-nums ${toneClass}`}>{value}</p>
    </div>
  );
}

function SelectedPointCard({
  point,
  meta,
}: {
  point: ChartPoint;
  meta: { label: string; unit: string };
}) {
  const delta = point.previousValue == null ? null : point.value - point.previousValue;

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-primary/20 bg-brand-primary/[0.06] px-3 py-2">
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-text-muted/75">
          {longDate(point.date)}
        </p>
        <p className="mt-0.5 text-sm font-semibold text-text-primary tabular-nums">
          {meta.label}: {formatValue(point.value, meta.unit)}
        </p>
      </div>
      {delta != null && (
        <p className={`text-xs font-semibold tabular-nums ${delta > 0 ? 'text-amber-500' : delta < 0 ? 'text-brand-primary' : 'text-text-muted'}`}>
          {delta > 0 ? '+' : ''}{formatValue(delta, meta.unit)}
        </p>
      )}
    </div>
  );
}

function BodyCompositionTooltip({
  active,
  payload,
  meta,
}: {
  active?: boolean;
  payload?: Array<{ payload?: ChartPoint; value?: number }>;
  meta: { label: string; unit: string };
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  const delta = point.previousValue == null ? null : point.value - point.previousValue;

  return (
    <div className="rounded-lg border border-[var(--color-border-mid)] bg-[var(--color-bg2)] px-3 py-2 shadow-lg">
      <p className="text-[10px] font-medium text-text-muted">{longDate(point.date)}</p>
      <p className="mt-1 text-sm font-semibold text-text-primary tabular-nums">
        {meta.label}: {formatValue(point.value, meta.unit)}
      </p>
      {delta != null && (
        <p className={`mt-0.5 text-[10px] font-medium tabular-nums ${delta > 0 ? 'text-amber-500' : delta < 0 ? 'text-brand-primary' : 'text-text-muted'}`}>
          {delta > 0 ? '+' : ''}{formatValue(delta, meta.unit)} desde {point.previousDate ? compactDate(point.previousDate) : 'a medição anterior'}
        </p>
      )}
    </div>
  );
}
