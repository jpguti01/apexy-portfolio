'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Droplets, Loader2, Plus } from 'lucide-react'
import { SecondaryPanel } from './secondary-panel'
import { celebrate } from '@/lib/feedback/celebrations'
import { appDay } from '@/lib/date/app-day'

interface Props {
  waterMl: number
  goalMl: number
}

export function HydrationQuickPanel({ waterMl, goalMl }: Props) {
  const router = useRouter()
  const [currentMl, setCurrentMl] = useState(waterMl)
  const [busyAmount, setBusyAmount] = useState<number | null>(null)
  const [savedAmount, setSavedAmount] = useState<number | null>(null)
  const [selectedAmount, setSelectedAmount] = useState(250)
  const [, startTransition] = useTransition()

  useEffect(() => {
    setCurrentMl(waterMl)
  }, [waterMl])

  const pct = goalMl > 0 ? Math.min(100, Math.round((currentMl / goalMl) * 100)) : 0
  const liters = (currentMl / 1000).toFixed(1)
  const goalL = (goalMl / 1000).toFixed(1)

  async function addWater() {
    if (busyAmount) return

    const amount = selectedAmount
    const nextMl = Math.min(10000, currentMl + amount)
    setBusyAmount(amount)
    setSavedAmount(null)

    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: appDay(), water_ml: nextMl }),
      })
      if (!res.ok) throw new Error('water_update_failed')

      setCurrentMl(nextMl)
      setSavedAmount(amount)
      celebrate('small')
      startTransition(() => router.refresh())
      window.setTimeout(() => setSavedAmount(null), 1100)
    } catch {
      setSavedAmount(null)
    } finally {
      setBusyAmount(null)
    }
  }

  return (
    <SecondaryPanel className="overflow-hidden">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Droplets size={14} className="text-brand-primary" />
          <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted">
            Hidratação
          </p>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="font-syne text-3xl font-black text-text-primary leading-none tabular-nums">
            {liters}
          </span>
          <span className="text-[11px] text-text-muted">/ {goalL}L</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div
            className="h-full bg-brand-primary/80 rounded-full transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] text-text-faint">{pct}% do dia</p>
          {savedAmount && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-primary">
              <Check size={11} /> +{savedAmount}ml
            </span>
          )}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <div className="grid grid-cols-3 gap-1 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] p-1">
            {[250, 500, 1000].map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setSelectedAmount(amount)}
                className={`h-7 rounded-full text-[10px] font-bold transition ${
                  selectedAmount === amount
                    ? 'bg-brand-primary text-on-primary shadow-[0_8px_18px_rgb(var(--color-primary-rgb)/0.2)]'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                +{amount >= 1000 ? '1L' : `${amount}ml`}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void addWater()}
            disabled={busyAmount !== null}
            className="inline-flex h-9 min-w-10 items-center justify-center rounded-full bg-brand-primary text-on-primary transition hover:scale-[1.03] disabled:opacity-60"
            aria-label="Adicionar agua"
          >
            {busyAmount ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          </button>
        </div>
      </div>
    </SecondaryPanel>
  )
}
