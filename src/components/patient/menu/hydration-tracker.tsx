'use client'

import { useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Droplets, Plus, Undo2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { createClient } from '@/lib/supabase/client'
import { useUnits } from '@/lib/units/units-provider'
import { cn } from '@/lib/utils'

interface Props {
  patientId: string
  date: string
  initialMl: number
  goalMl?: number
}

const WATER_AMOUNTS = [
  { label: '+250', ml: 250 },
  { label: '+500', ml: 500 },
  { label: '+1L', ml: 1000 },
]

export function HydrationTracker({ patientId, date, initialMl, goalMl = 3000 }: Props) {
  const t = useTranslations('today')
  const { system, formatVolume } = useUnits()
  const isImperial = system === 'imperial'
  const [ml, setMl] = useState(initialMl)
  const [isPending, startTransition] = useTransition()
  const [lastAdd, setLastAdd] = useState<number | null>(null)
  const [selectedAdd, setSelectedAdd] = useState(250)
  const [justUpdated, setJustUpdated] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const pct = Math.min(1, ml / goalMl)
  const liters = (ml / 1000).toFixed(ml % 1000 === 0 ? 1 : 2)
  const goalLiters = (goalMl / 1000).toFixed(1)
  const reachedGoal = ml >= goalMl

  function adjust(delta: number) {
    const next = Math.max(0, ml + delta)
    setMl(next)
    if (delta > 0) setLastAdd(delta)
    startTransition(async () => {
      const { error } = await supabase
        .from('daily_checkins')
        .upsert(
          { patient_id: patientId, date, water_ml: next, source: 'app' },
          { onConflict: 'patient_id,date' },
        )
      if (error) {
        setMl(ml)
        return
      }
      setJustUpdated(true)
      setTimeout(() => setJustUpdated(false), 1200)
      router.refresh()

      // Invalida cache de insights do Apex (best-effort, falha silenciosa)
      fetch('/api/apex/insights/invalidate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ eventType: 'hydration_updated' }),
      }).catch(() => {})
    })
  }

  return (
    <div className="apex-card relative overflow-hidden p-5">
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="apex-icon-tile flex h-11 w-11 items-center justify-center rounded-[16px]">
            <Droplets size={18} className="text-brand-blue" />
          </div>
          <div>
            <p className="font-syne text-[10px] uppercase tracking-[0.14em] text-text-muted">
              {t('hydration.label')}
            </p>
            <p className="numeric font-syne text-[24px] font-extrabold leading-none text-text-primary">
              {isImperial ? (
                <>
                  {formatVolume(ml)}{' '}
                  <span className="text-sm font-normal text-text-muted">/ {formatVolume(goalMl)}</span>
                </>
              ) : (
                <>
                  {liters}L <span className="text-sm font-normal text-text-muted">/ {goalLiters}L</span>
                </>
              )}
            </p>
          </div>
        </div>
        <AnimatePresence mode="wait">
          {reachedGoal ? (
            <motion.span
              key="done"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="inline-flex items-center gap-1 rounded-full border border-brand-primary/25 bg-brand-primary/10 px-2 py-1 font-syne text-[10px] font-bold uppercase tracking-wider text-brand-primary"
            >
              <Check size={11} /> {t('hydration.goal_reached')}
            </motion.span>
          ) : (
            <motion.span
              key="pct"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="numeric text-xs text-text-muted"
            >
              {Math.round(pct * 100)}%
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="metric-rail relative mt-4 h-2 overflow-hidden rounded-full">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(to right, #9cc84a, var(--color-primary))' }}
          initial={false}
          animate={{ width: `${pct * 100}%` }}
          transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
        />
      </div>

      <div className="relative mt-4 grid gap-2">
        <div className="grid grid-cols-3 gap-1 rounded-[16px] border border-[var(--color-border)] bg-[var(--material-control)] p-1">
          {WATER_AMOUNTS.map((qa) => {
            const active = selectedAdd === qa.ml
            return (
              <button
                key={qa.label}
                type="button"
                onClick={() => setSelectedAdd(qa.ml)}
                className={cn(
                  'min-h-9 rounded-[12px] font-syne text-xs font-bold transition-all',
                  active
                    ? 'bg-brand-primary text-on-primary shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.24)]'
                    : 'text-text-muted hover:bg-[var(--material-active)] hover:text-text-primary',
                )}
              >
                {isImperial ? formatVolume(qa.ml) : qa.label}
              </button>
            )
          })}
        </div>

        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => adjust(selectedAdd)}
          disabled={isPending}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-brand-primary px-4 font-syne text-sm font-black text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Plus size={14} strokeWidth={2.5} />
          {isImperial ? formatVolume(selectedAdd) : `Adicionar ${selectedAdd >= 1000 ? '1L' : `${selectedAdd}ml`}`}
        </motion.button>

        {ml > 0 && lastAdd && (
          <motion.button
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => { adjust(-lastAdd); setLastAdd(null) }}
            disabled={isPending}
            title={t('hydration.undo_title', { ml: lastAdd })}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[14px] border border-[var(--color-border)] bg-[var(--material-control)] px-3 text-xs font-semibold text-text-muted transition hover:bg-[var(--material-active)] hover:text-text-primary disabled:opacity-50"
          >
            <Undo2 size={14} />
            Desfazer último
          </motion.button>
        )}
      </div>

      <AnimatePresence>
        {justUpdated && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-brand-primary/25 bg-brand-primary/10 px-2 py-0.5 text-[10px] font-semibold text-brand-primary"
          >
            <Check size={10} /> {t('hydration.saved')}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
