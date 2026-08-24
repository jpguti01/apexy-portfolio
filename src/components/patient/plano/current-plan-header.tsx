import { Crown, Sparkles, Zap, type LucideIcon } from 'lucide-react'

type PatientTier = 'free' | 'pro' | 'master'

const TIER_META: Record<PatientTier, { tagline: string; icon: LucideIcon; rgb: string }> = {
  free: { tagline: 'Comece sua jornada', icon: Zap, rgb: '245 158 11' },
  pro: { tagline: 'Acompanhamento profissional', icon: Sparkles, rgb: 'var(--color-primary-rgb)' },
  master: { tagline: 'Especialista dedicado', icon: Crown, rgb: '168 85 247' },
}

export function CurrentPlanHeader({
  tier,
  startedAt,
  expiresAt,
  consultationsUsed,
}: {
  tier: PatientTier
  startedAt: string | null
  expiresAt: string | null
  /** Master only — consultas usadas no ciclo atual (vs 1 incluída/mês). */
  consultationsUsed?: number
}) {
  const meta = TIER_META[tier]
  const Icon = meta.icon
  const tierLabel = tier.charAt(0).toUpperCase() + tier.slice(1)

  return (
    <div
      className="rounded-card border p-6 flex items-center justify-between gap-4 flex-wrap"
      style={{
        borderColor: `rgb(${meta.rgb} / 0.35)`,
        background: `linear-gradient(135deg, rgb(${meta.rgb} / 0.08), transparent 60%), var(--color-bg2)`,
        boxShadow: `0 0 32px -16px rgb(${meta.rgb} / 0.4)`,
      }}
    >
      <div className="flex items-center gap-4">
        <span
          className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: `linear-gradient(135deg, rgb(${meta.rgb} / 0.22), rgb(${meta.rgb} / 0.08))`,
            border: `1px solid rgb(${meta.rgb} / 0.4)`,
            color: `rgb(${meta.rgb})`,
          }}
        >
          <Icon size={22} strokeWidth={1.85} />
        </span>
        <div>
          <p className="text-[10px] uppercase tracking-widest text-text-muted mb-0.5">Plano atual</p>
          <p className="font-syne text-lg font-extrabold text-text-primary">
            {tierLabel} <span className="text-text-muted font-medium">· {meta.tagline}</span>
          </p>
          {startedAt && (
            <p className="text-xs text-text-muted mt-1.5">
              Desde {new Date(startedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
            </p>
          )}
          {expiresAt && (
            <p className="text-xs text-text-muted mt-0.5">
              Renova em {new Date(expiresAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
            </p>
          )}
        </div>
      </div>

      {tier === 'master' && (
        <div className="flex items-center gap-3">
          <div
            className="rounded-card px-4 py-3 border text-right"
            style={{ borderColor: `rgb(${meta.rgb} / 0.3)`, background: `rgb(${meta.rgb} / 0.06)` }}
          >
            <p className="text-[10px] uppercase tracking-widest text-text-muted">Consulta este mês</p>
            <p className="font-syne text-lg font-extrabold text-text-primary">
              {consultationsUsed ?? 0}<span className="text-text-muted text-sm font-medium">/1</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
