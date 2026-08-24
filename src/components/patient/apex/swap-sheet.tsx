'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export type SwapOption = {
  name: string
  kcal: number
  protein_g: number
  carbs_g: number
  fat_g: number
  meta?: string
  sets?: number
  reps?: string
  rest_seconds?: number
}

interface Props {
  title: string
  current: { name: string; kcal: number }
  options: SwapOption[]
  onConfirm: (option: SwapOption) => Promise<void>
  onCancel: () => void
  open: boolean
}

export function SwapSheet({ title, current, options, onConfirm, onCancel, open }: Props) {
  const [selected, setSelected] = useState<number>(0)
  const [submitting, setSubmitting] = useState(false)

  if (options.length === 0) return null

  const handleConfirm = async () => {
    setSubmitting(true)
    try {
      await onConfirm(options[selected])
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/60 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
          />
          <motion.div
            className="fixed bottom-0 left-0 right-0 bg-app-bg2 border-t border-border-subtle rounded-t-3xl p-6 z-50 max-w-md mx-auto"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          >
            <h3 className="font-syne font-bold text-lg text-text-primary mb-1">{title}</h3>
            <p className="text-xs text-text-muted mb-4">
              Atual: <span className="text-text-primary">{current.name}</span>
              {current.kcal > 0 ? ` - ${Math.round(current.kcal)} kcal` : ''}
            </p>

            <p className="text-[11px] tracking-widest uppercase text-text-muted/80 mb-2 font-syne">
              Sugestoes equivalentes
            </p>

            <div className="space-y-2 mb-5">
              {options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelected(i)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    selected === i
                      ? 'border-brand-accent bg-brand-accent/10'
                      : 'border-border-subtle bg-app-bg3 hover:border-border-strong'
                  }`}
                >
                  <p className="font-semibold text-sm text-text-primary">{opt.name}</p>
                  {(opt.kcal > 0 || opt.protein_g > 0 || opt.carbs_g > 0 || opt.fat_g > 0) && (
                    <p className="text-[11px] text-text-muted mt-0.5">
                      {Math.round(opt.kcal)} kcal - {opt.protein_g}P {opt.carbs_g}C {opt.fat_g}G
                    </p>
                  )}
                  {opt.sets && opt.reps && (
                    <p className="text-[11px] text-text-muted mt-0.5">
                      {opt.sets} series - {opt.reps} reps - {opt.rest_seconds ?? 60}s descanso
                    </p>
                  )}
                  {opt.meta && <p className="text-[10px] text-brand-accent mt-1">{opt.meta}</p>}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-3 rounded-xl border border-border-subtle text-text-muted text-sm font-medium"
                disabled={submitting}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting}
                className="flex-1 py-3 rounded-xl bg-brand-accent text-app-bg font-syne font-bold text-sm disabled:opacity-50"
              >
                {submitting ? 'Salvando...' : 'Confirmar troca'}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
