import { ArrowRight, Clock } from 'lucide-react'

type Tier = 'free' | 'pro' | 'master'

interface Event {
  from_tier: string | null
  to_tier: string
  reason: string
  created_at: string
}

const TIER_COLOR: Record<Tier, string> = {
  free: '245 158 11',
  pro: 'var(--color-primary-rgb)',
  master: '168 85 247',
}

const REASON_LABEL: Record<string, string> = {
  upgrade: 'Upgrade',
  downgrade: 'Downgrade',
  renewal: 'Renovação',
  expired: 'Expirou',
  manual: 'Ajuste manual',
  signup: 'Início',
}

export function SubscriptionHistory({ events }: { events: Event[] }) {
  if (events.length === 0) return null

  return (
    <div>
      <h2 className="font-syne text-lg font-extrabold text-text-primary mb-3 flex items-center gap-2">
        <Clock size={18} className="text-text-muted" />
        Histórico do plano
      </h2>
      <div className="rounded-card border border-[var(--color-border)] bg-[var(--color-bg2)] divide-y divide-[var(--color-hairline)]">
        {events.map((e, i) => {
          const fromTier = (e.from_tier ?? null) as Tier | null
          const toTier = e.to_tier as Tier
          const reasonLabel = REASON_LABEL[e.reason] ?? e.reason
          return (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {fromTier && (
                  <>
                    <TierChip tier={fromTier} />
                    <ArrowRight size={12} className="text-text-faint shrink-0" />
                  </>
                )}
                <TierChip tier={toTier} />
                <span className="text-[11px] text-text-muted ml-2 truncate">{reasonLabel}</span>
              </div>
              <span className="text-xs text-text-muted shrink-0 tabular-nums">
                {new Date(e.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TierChip({ tier }: { tier: Tier }) {
  const rgb = TIER_COLOR[tier]
  return (
    <span
      className="inline-flex items-center rounded-full border px-2 py-0.5 font-syne text-[10px] font-bold uppercase tracking-wider"
      style={{
        borderColor: `rgb(${rgb} / 0.4)`,
        background: `rgb(${rgb} / 0.1)`,
        color: `rgb(${rgb})`,
      }}
    >
      {tier}
    </span>
  )
}
