'use client'

import Link from 'next/link'
import { ArrowRight, Flag, LockKeyhole, Sparkles, Trophy, Users, type LucideIcon } from 'lucide-react'
import { TierSeal } from '@/components/patient/tier/tier-seal'
import { TierProgressRing } from '@/components/patient/tier/tier-progress-ring'
import {
  ACHIEVEMENT_TIER_ORDER,
  TIER_CONFIG,
  getNextTier,
  getTierForLevel,
} from '@/lib/achievements/tiers'
import { getXpProgressInLevel } from '@/lib/achievements/level'
import { cn } from '@/lib/utils'

interface Props {
  xp: number
  level: number
  unlockedCount: number
  totalCount: number
  pendingRewardsCount?: number
}

export function ConquistasHero({
  xp,
  level,
  unlockedCount,
  totalCount,
  pendingRewardsCount = 0,
}: Props) {
  const tier = getTierForLevel(level)
  const cfg = TIER_CONFIG[tier]
  const { xpInLevel, xpForNextLevel, progress } = getXpProgressInLevel(xp)
  const next = getNextTier(tier)
  const nextCfg = next ? TIER_CONFIG[next.tier] : null
  const unlockedPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0

  return (
    <section
      className="relative mb-6 overflow-hidden rounded-[28px] border border-[var(--color-border)] bg-[var(--material-card)] p-5 shadow-card md:p-7"
      style={{
        background: `radial-gradient(circle at 14% 14%, ${cfg.color}24, transparent 34%), radial-gradient(circle at 88% 20%, ${cfg.colorSoft}14, transparent 34%), var(--material-card)`,
      }}
    >
      <div className="grid gap-7 lg:grid-cols-[330px_minmax(0,1fr)] lg:items-center">
        <div className="relative flex justify-center lg:justify-start">
          <div
            className="absolute inset-y-4 left-1/2 w-48 -translate-x-1/2 rounded-full blur-3xl lg:left-28 lg:translate-x-0"
            style={{ background: `${cfg.color}24` }}
            aria-hidden
          />
          <TierProgressRing xp={xp} level={level} size={260}>
            <TierSeal tier={tier} size={152} />
          </TierProgressRing>
        </div>

        <div className="relative z-10 min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.16em]"
              style={{ borderColor: `${cfg.color}66`, color: cfg.color, background: `${cfg.color}14` }}
            >
              <Trophy size={12} />
              {cfg.label} · {cfg.identity}
            </span>
            <span className="rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
              Rank vivo Apexy
            </span>
          </div>

          <h2 className="max-w-3xl font-syne text-4xl font-extrabold leading-none text-text-primary md:text-6xl">
            Lv.{level} em progressao real.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted md:text-base">
            {cfg.promise} Cada check-in, treino, refeicao e prova social move seu rank e abre
            desafios mais fortes com amigos.
          </p>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <RankMetric icon={Sparkles} value={`${xpInLevel}/${xpForNextLevel || '-'}`} label="XP no nivel" color={cfg.color} />
            <RankMetric icon={Flag} value={`${unlockedPct}%`} label="Conquistas abertas" color={cfg.color} />
            <RankMetric icon={Trophy} value={pendingRewardsCount} label="Recompensas" color={cfg.color} />
            <RankMetric icon={Users} value={nextCfg ? nextCfg.label : 'Topo'} label={nextCfg ? `Proximo no Lv.${next?.atLevel}` : 'Rank maximo'} color={cfg.color} />
          </div>

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-text-muted">
              <span>Barra do nivel atual</span>
              <span className="font-mono">{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--material-active)]">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, ${cfg.color}, ${cfg.colorSoft})` }}
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/voce/ranking?scope=amigos&period=semana"
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-4 py-2.5 font-syne text-sm font-bold text-on-primary transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              Competir com amigos <ArrowRight size={15} />
            </Link>
            <Link
              href="/hoje"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-4 py-2.5 font-syne text-sm font-bold text-text-primary transition-colors hover:bg-[var(--material-active)]"
            >
              Ganhar XP hoje <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        {ACHIEVEMENT_TIER_ORDER.map((tierSlug) => {
          const item = TIER_CONFIG[tierSlug]
          const active = tierSlug === tier
          const locked = level < item.minLevel
          return (
            <div
              key={tierSlug}
              className={cn(
                'rounded-[18px] border bg-[var(--material-control)] p-3 transition-all',
                active ? 'scale-[1.02] shadow-card' : locked ? 'opacity-55' : 'opacity-90'
              )}
              style={{
                borderColor: active ? item.color : `${item.color}33`,
                boxShadow: active ? `0 0 32px -14px ${item.color}` : undefined,
              }}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <TierSeal tier={tierSlug} size={36} />
                {locked && <LockKeyhole size={13} className="text-text-muted" />}
              </div>
              <p className="font-syne text-sm font-extrabold text-text-primary">{item.label}</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-text-muted">
                Lv.{item.minLevel}-{item.maxLevel}
              </p>
              <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-text-muted">{item.identity}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function RankMetric({
  icon: Icon,
  value,
  label,
  color,
}: {
  icon: LucideIcon
  value: string | number
  label: string
  color: string
}) {
  return (
    <div className="rounded-[18px] border border-[var(--color-border)] bg-[var(--material-control)] p-3">
      <div className="mb-2 flex items-center gap-2">
        <span
          className="inline-flex h-7 w-7 items-center justify-center rounded-full"
          style={{ background: `${color}18`, color }}
        >
          <Icon size={14} />
        </span>
      </div>
      <p className="font-syne text-2xl font-extrabold leading-none text-text-primary">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-text-muted">{label}</p>
    </div>
  )
}
