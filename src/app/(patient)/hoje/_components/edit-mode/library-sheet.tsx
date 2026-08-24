'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Plus, Sparkles, X } from 'lucide-react'
import { useEffect } from 'react'
import { useEditMode } from './edit-mode-provider'
import type { CockpitSlotId } from '@/lib/cockpit/edit-mode'

const PANEL_LABELS: Record<CockpitSlotId, string> = {
  specimen: 'Specimen',
  welcome: 'Boas-vindas',
  streak: 'Sequência',
  hydration_quick: 'Hidratação',
  next_appointment: 'Próxima consulta',
  apex_briefing: 'Briefing IA',
  adherence_quick: 'Adesão',
  specialist: 'Especialista',
  reminders: 'Lembretes',
  vitals: 'Vitais',
  quest: 'Quest do dia',
}

const PANEL_DESCRIPTIONS: Record<CockpitSlotId, string> = {
  specimen: 'Avatar 3D com seu progresso do dia',
  welcome: 'Saudação e foco do dia',
  streak: 'Sua sequência atual e recorde',
  hydration_quick: 'Quanto você bebeu hoje',
  next_appointment: 'Próxima consulta agendada',
  apex_briefing: 'Briefing diário da IA',
  adherence_quick: 'Quanto da sua rotina você cumpriu',
  specialist: 'Mensagens do seu especialista',
  reminders: 'Lembretes e nudges importantes',
  vitals: 'Sono, freq. cardíaca, prontidão',
  quest: 'Missão extra do dia',
}

interface Props {
  open: boolean
  onClose: () => void
}

export function LibrarySheet({ open, onClose }: Props) {
  const { layout, showPanel } = useEditMode()

  const hiddenPanels = layout.filter((p) => p.hidden)

  // Esc closes
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Lock body scroll when open
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  function handleAdd(id: CockpitSlotId) {
    showPanel(id)
    // close the sheet after the user picks something — feels snappier
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="library-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm"
            aria-hidden
          />

          {/* Sheet */}
          <motion.div
            key="library-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Adicionar painel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="
              fixed bottom-0 left-0 right-0 z-[71]
              max-h-[85vh]
              rounded-t-[28px]
              bg-[#1a1a1f]
              border-t border-white/10
              shadow-2xl shadow-black/50
              flex flex-col
            "
          >
            {/* Drag handle */}
            <div className="pt-3 pb-1 flex items-center justify-center">
              <div className="h-1.5 w-12 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-2 pb-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-brand-primary" aria-hidden />
                <h2 className="text-base font-semibold text-white">
                  Adicionar painel
                </h2>
              </div>
              <button
                onClick={onClose}
                className="h-9 w-9 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition"
                aria-label="Fechar"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto px-5 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {hiddenPanels.length === 0 ? (
                <EmptyState />
              ) : (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hiddenPanels.map((panel) => (
                    <motion.li
                      key={panel.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                    >
                      <motion.button
                        type="button"
                        onClick={() => handleAdd(panel.id)}
                        whileTap={{ scale: 0.97 }}
                        className="
                          w-full text-left
                          rounded-2xl
                          border border-white/10 hover:border-brand-primary/50
                          bg-white/[0.04] hover:bg-white/[0.08]
                          p-4
                          flex items-start gap-3
                          transition-colors
                          focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60
                        "
                      >
                        <span
                          aria-hidden
                          className="
                            shrink-0 mt-0.5 h-9 w-9 rounded-full
                            bg-brand-primary/15 text-brand-primary
                            flex items-center justify-center
                          "
                        >
                          <Plus className="size-5" strokeWidth={2.5} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm font-semibold text-white">
                            {PANEL_LABELS[panel.id]}
                          </span>
                          <span className="block text-xs text-white/55 mt-0.5">
                            {PANEL_DESCRIPTIONS[panel.id]}
                          </span>
                        </span>
                      </motion.button>
                    </motion.li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function EmptyState() {
  return (
    <div className="py-10 text-center">
      <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-brand-primary/15 flex items-center justify-center">
        <Sparkles className="size-6 text-brand-primary" aria-hidden />
      </div>
      <p className="text-sm font-medium text-white">
        Todos os painéis já estão visíveis
      </p>
      <p className="text-xs text-white/55 mt-1">
        Oculte algum no botão minus para depois adicionar de volta aqui.
      </p>
    </div>
  )
}
