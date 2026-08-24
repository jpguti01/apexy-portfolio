'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Clock, Check, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  getTimeSuggestion,
  isSuggestionDismissed,
  dismissSuggestion,
  getSuggestionLabel,
  type TimeBasedSuggestion,
} from '@/lib/cockpit/edit-mode/time-based'
import { useEditMode } from './edit-mode-provider'

/**
 * Toast contextual que aparece UMA vez por dia (por preset) sugerindo
 * trocar pro layout time-based ideal pro horário atual.
 *
 * Posicionado bottom-right, NÃO bloqueia interação, fácil dismissar.
 */
export function TimeSuggestionToast() {
  const { isEditMode, applyPreset } = useEditMode()
  const [suggestion, setSuggestion] = useState<TimeBasedSuggestion | null>(null)

  useEffect(() => {
    if (!isEditMode) {
      setSuggestion(null)
      return
    }
    const s = getTimeSuggestion()
    if (!s) return
    if (isSuggestionDismissed(s)) return
    // Pequeno delay pra não ser intrusivo no entrar em edit mode
    const timer = setTimeout(() => setSuggestion(s), 1200)
    return () => clearTimeout(timer)
  }, [isEditMode])

  function handleAccept() {
    if (!suggestion) return
    applyPreset(suggestion.presetId)
    dismissSuggestion(suggestion)
    setSuggestion(null)
  }

  function handleDismiss() {
    if (!suggestion) return
    dismissSuggestion(suggestion)
    setSuggestion(null)
  }

  return (
    <AnimatePresence>
      {suggestion && isEditMode && (
        <motion.div
          initial={{ x: 350, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 350, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          role="region"
          aria-label="Sugestão de layout pra este horário"
          className="
            fixed bottom-6 right-6 z-[55]
            w-[280px]
            rounded-2xl
            bg-black/90 backdrop-blur-xl
            border border-brand-primary/30
            shadow-2xl shadow-brand-primary/20
            p-3
          "
        >
          <div className="flex items-start gap-2 mb-2">
            <span
              className="
                flex h-8 w-8 items-center justify-center rounded-full flex-shrink-0
                bg-brand-primary/15 text-brand-primary
              "
            >
              <Clock className="size-4" strokeWidth={2.2} />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-brand-primary mb-0.5">
                Apex sugere
              </div>
              <div className="text-sm font-semibold text-white leading-tight">
                Trocar pra preset {getSuggestionLabel(suggestion)}
              </div>
            </div>
            <button
              onClick={handleDismiss}
              aria-label="Dispensar"
              className="text-white/40 hover:text-white/80 transition"
            >
              <X className="size-4" strokeWidth={2.5} />
            </button>
          </div>

          <p className="text-[11px] text-white/65 leading-snug mb-3">
            {suggestion.reason}
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAccept}
              className="
                flex-1 h-8 rounded-full
                flex items-center justify-center gap-1.5
                bg-brand-primary text-black text-[11px] font-semibold
                hover:opacity-90 transition
              "
            >
              <Check className="size-3" strokeWidth={3} />
              Aplicar agora
            </button>
            <button
              onClick={handleDismiss}
              className="
                h-8 px-3 rounded-full
                text-[11px] text-white/65 hover:text-white
                hover:bg-white/8 transition
              "
            >
              Depois
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
