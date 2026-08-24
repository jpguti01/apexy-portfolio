'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Sparkles, X } from 'lucide-react'
import { shouldShowRegenBanner, type Tier } from '@/lib/plans/policy'

const SNOOZE_KEY = 'regen_banner_snoozed_until'
const SNOOZE_DAYS = 7

interface Props {
  tier: Tier
  lastNutritionRegenAt: string | null
  lastWorkoutRegenAt: string | null
  apexHref: string
}

export function RegenReminderBanner({
  tier,
  lastNutritionRegenAt,
  lastWorkoutRegenAt,
  apexHref,
}: Props) {
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const snoozedUntil = localStorage.getItem(SNOOZE_KEY)
    if (snoozedUntil && new Date(snoozedUntil) > new Date()) {
      setDismissed(true)
    }
  }, [])

  const lastNut = lastNutritionRegenAt ? new Date(lastNutritionRegenAt) : null
  const lastWk = lastWorkoutRegenAt ? new Date(lastWorkoutRegenAt) : null
  const showNut = shouldShowRegenBanner(tier, lastNut)
  const showWk = shouldShowRegenBanner(tier, lastWk)

  if (dismissed || (!showNut && !showWk)) return null

  const handleSnooze = () => {
    const until = new Date()
    until.setDate(until.getDate() + SNOOZE_DAYS)
    localStorage.setItem(SNOOZE_KEY, until.toISOString())
    setDismissed(true)
  }

  if (tier === 'free') {
    return (
      <div className="apex-card flex items-center gap-3 border-brand-primary/20 bg-brand-primary/[0.045] p-4">
        <div className="apex-icon-tile flex-shrink-0">
          <Sparkles size={18} className="text-brand-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-sm font-bold text-text-primary">Hora de variar seu plano</p>
          <p className="mt-0.5 text-xs text-text-muted">Faça upgrade para renovar dieta e treino com mais frequência.</p>
        </div>
        <button
          type="button"
          onClick={handleSnooze}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-[var(--material-active)] hover:text-text-primary"
          aria-label="Ocultar lembrete"
        >
          <X size={15} />
        </button>
      </div>
    )
  }

  return (
    <div className="apex-card border-brand-primary/20 bg-brand-primary/[0.045] p-4">
      <div className="flex items-start gap-3">
        <div className="apex-icon-tile flex-shrink-0">
          <Sparkles size={18} className="text-brand-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-sm font-bold text-text-primary">Hora de variar seu plano</p>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Já faz um bom tempo desde a última renovação. Pedir um ajuste ao Apex ajuda a manter dieta e treino responsivos ao seu corpo.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={apexHref}
              className="rounded-full bg-text-primary px-3 py-1.5 font-syne text-xs font-bold text-app-bg transition-opacity hover:opacity-90"
            >
              Pedir renovação
            </Link>
            <button
              type="button"
              onClick={handleSnooze}
              className="rounded-full border border-[var(--color-border)] px-3 py-1.5 text-xs text-text-muted transition-colors hover:text-text-primary"
            >
              Adiar 7 dias
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
