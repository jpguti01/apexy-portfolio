'use client'

import Link from 'next/link'
import { ArrowRight, Minus, Scale, TrendingDown, TrendingUp } from 'lucide-react'
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge'
import { smoothAreaPath, smoothPath, type Point } from '@/lib/charts/smooth-path'
import { useUnits } from '@/lib/units/units-provider'

interface Props {
  weights: { date: string; weight_kg: number | null }[]
}

export function WeightSparklineCard({ weights }: Props) {
  const { formatWeight } = useUnits()
  const valid = weights.filter(
    (w): w is { date: string; weight_kg: number } => w.weight_kg !== null,
  )

  if (valid.length < 2) {
    return (
      <div className="apex-card relative isolate overflow-hidden p-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(circle at 16% 0%, rgb(var(--color-primary-rgb) / 0.1), transparent 38%)',
          }}
        />
        <div className="mb-3 flex items-center gap-2">
          <ApexyIconBadge icon={Scale} tone="lime" size="sm" />
          <h3 className="font-syne text-sm font-bold text-text-primary">Peso 7 dias</h3>
        </div>
        <div className="mb-3 h-14 rounded-input border border-dashed border-white/10 bg-white/[0.025] px-3 py-2">
          <div className="flex h-full items-end gap-1">
            {[20, 42, 30, 54, 38, 64, 48].map((height, index) => (
              <span key={index} className="flex-1 rounded-t-full bg-white/[0.055]" style={{ height: `${height}%` }} />
            ))}
          </div>
        </div>
        <p className="text-xs leading-relaxed text-text-muted">
          Faça dois check-ins com peso para liberar sua curva de evolução.
        </p>
        <Link
          href="/hoje#checkin"
          className="group mt-4 inline-flex w-full items-center justify-between rounded-input bg-brand-primary px-3 py-2 text-xs font-semibold text-on-primary"
        >
          Fazer check-in
          <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    )
  }

  const latest = valid[0].weight_kg
  const earliest = valid[valid.length - 1].weight_kg
  const delta = latest - earliest
  const stable = Math.abs(delta) < 0.05
  const Icon = delta > 0.1 ? TrendingUp : delta < -0.1 ? TrendingDown : Minus

  const min = Math.min(...valid.map((v) => v.weight_kg))
  const max = Math.max(...valid.map((v) => v.weight_kg))
  const range = max - min || 1
  const points: Point[] = valid
    .slice()
    .reverse()
    .map((value, index, arr) => ({
      x: (index / Math.max(1, arr.length - 1)) * 100,
      y: 100 - ((value.weight_kg - min) / range) * 100,
    }))
  const linePath = smoothPath(points)
  const areaPath = smoothAreaPath(points, 100)

  return (
    <div className="apex-card p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="font-syne text-sm font-bold text-text-primary">Peso 7 dias</h3>
        <span className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-xs font-semibold text-text-muted numeric">
          <Icon size={12} />
          {stable ? '' : delta > 0 ? '+' : '-'}
          {formatWeight(Math.abs(delta))}
        </span>
      </div>
      <div className="mb-2 flex items-end justify-between">
        <span className="font-syne text-2xl font-extrabold text-text-primary numeric">
          {formatWeight(latest)}
        </span>
        <span className="text-[10px] uppercase tracking-widest text-text-muted">último check-in</span>
      </div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-12 w-full">
        <defs>
          <linearGradient id="weight-rail-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#weight-rail-grad)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}
