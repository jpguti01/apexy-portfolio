'use client'

import { useId, useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  getTimeTicks,
  getWeightDomain,
  prepareWeightSeries,
  type WeightSeriesPoint,
} from '@/lib/charts/weight-series'

interface Props {
  data: WeightSeriesPoint[]
  targetWeightKg?: number | null
  variant?: 'compact' | 'full'
}

const compactDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
})
const longDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})
const weightFormat = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

function formatDate(timestamp: number, detailed = false) {
  return (detailed ? longDate : compactDate).format(new Date(timestamp))
}

export function ProfessionalWeightChart({
  data,
  targetWeightKg = null,
  variant = 'full',
}: Props) {
  const gradientId = `weight-area-${useId().replaceAll(':', '')}`
  const series = useMemo(() => prepareWeightSeries(data), [data])
  const domain = useMemo(
    () => getWeightDomain(series, targetWeightKg),
    [series, targetWeightKg],
  )
  const timeTicks = useMemo(() => getTimeTicks(series), [series])

  if (series.length < 2) return null

  const first = series[0]
  const latest = series.at(-1)!
  const delta = latest.weight - first.weight
  const average = series.reduce((sum, point) => sum + point.weight, 0) / series.length
  const showDots = series.length <= 16
  const compact = variant === 'compact'

  return (
    <div className="min-w-0">
      <div
        className={compact ? 'h-[164px] w-full' : 'h-[250px] w-full sm:h-[280px]'}
        aria-label={`Evolução do peso de ${weightFormat.format(first.weight)} para ${weightFormat.format(latest.weight)} kg`}
        role="img"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={series}
            margin={
              compact
                ? { top: 12, right: 8, bottom: 0, left: -12 }
                : { top: 16, right: 14, bottom: 4, left: 0 }
            }
            accessibilityLayer
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid
              vertical={false}
              stroke="var(--color-border)"
              strokeDasharray="3 5"
              opacity={0.42}
            />
            <XAxis
              dataKey="timestamp"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              ticks={timeTicks}
              tickFormatter={(value) => formatDate(Number(value))}
              tick={{ fontSize: compact ? 9 : 10, fill: 'var(--color-muted)' }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              domain={domain}
              tickFormatter={(value) => weightFormat.format(Number(value))}
              tick={{ fontSize: compact ? 9 : 10, fill: 'var(--color-muted)' }}
              axisLine={false}
              tickLine={false}
              tickCount={compact ? 3 : 5}
              width={compact ? 38 : 48}
            />

            {targetWeightKg != null && (
              <ReferenceLine
                y={targetWeightKg}
                stroke="var(--color-muted)"
                strokeDasharray="5 5"
                strokeOpacity={0.75}
                label={
                  compact
                    ? undefined
                    : {
                        value: `Meta ${weightFormat.format(targetWeightKg)} kg`,
                        position: 'insideTopRight',
                        fill: 'var(--color-muted)',
                        fontSize: 10,
                      }
                }
              />
            )}

            <Tooltip
              cursor={{
                stroke: 'var(--color-border-mid)',
                strokeWidth: 1,
                strokeDasharray: '3 3',
              }}
              labelFormatter={(value) => formatDate(Number(value), true)}
              formatter={(value) => [
                `${weightFormat.format(Number(value))} kg`,
                'Peso registrado',
              ]}
              contentStyle={{
                background: 'rgba(8, 10, 12, 0.97)',
                border: '1px solid var(--color-border-mid)',
                borderRadius: 8,
                boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
                color: 'var(--color-text)',
                fontSize: 11,
              }}
              labelStyle={{
                color: 'var(--color-muted)',
                fontSize: 10,
                marginBottom: 3,
              }}
            />

            <Area
              type="linear"
              dataKey="weight"
              stroke="var(--color-primary)"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={`url(#${gradientId})`}
              dot={
                showDots
                  ? {
                      r: compact ? 2.2 : 2.7,
                      fill: 'var(--color-bg2)',
                      stroke: 'var(--color-primary)',
                      strokeWidth: 1.7,
                    }
                  : false
              }
              activeDot={{
                r: 5,
                fill: 'var(--color-primary)',
                stroke: 'var(--color-bg2)',
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {!compact && (
        <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[var(--color-hairline)] pt-4 sm:grid-cols-4">
          <ChartFact label="Último" value={`${weightFormat.format(latest.weight)} kg`} />
          <ChartFact
            label="Variação"
            value={`${delta > 0 ? '+' : ''}${weightFormat.format(delta)} kg`}
            tone={delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral'}
          />
          <ChartFact label="Média" value={`${weightFormat.format(average)} kg`} />
          <ChartFact label="Medições" value={String(series.length)} />
        </div>
      )}
    </div>
  )
}

function ChartFact({
  label,
  value,
  tone = 'neutral',
}: {
  label: string
  value: string
  tone?: 'up' | 'down' | 'neutral'
}) {
  const valueClass =
    tone === 'up'
      ? 'text-amber-400'
      : tone === 'down'
        ? 'text-brand-primary'
        : 'text-text-primary'

  return (
    <div>
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-text-muted">
        {label}
      </p>
      <p className={`mt-1 text-sm font-bold tabular-nums ${valueClass}`}>{value}</p>
    </div>
  )
}
