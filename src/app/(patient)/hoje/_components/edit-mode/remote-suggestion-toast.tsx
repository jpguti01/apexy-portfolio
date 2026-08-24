'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, Check, X, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useEditMode } from './edit-mode-provider'

/**
 * V2.1 Live Collab — Toast bottom-right que aparece quando specialist
 * envia uma sugestão de layout. Paciente Aceita (apply + dirty trip) ou
 * Rejeita (descarta). Haptic feedback nos dois caminhos.
 */
export function RemoteSuggestionToast() {
  const {
    pendingRemoteLayout,
    pendingRemoteFrom,
    acceptRemoteSuggestion,
    rejectRemoteSuggestion,
  } = useEditMode()

  const [authorName, setAuthorName] = useState<string | null>(null)
  const [loadingAuthor, setLoadingAuthor] = useState(false)

  useEffect(() => {
    if (!pendingRemoteFrom) {
      setAuthorName(null)
      return
    }
    let cancelled = false
    setLoadingAuthor(true)
    fetch(`/api/profiles/${pendingRemoteFrom}/name`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return
        setAuthorName((data?.name as string | undefined) ?? null)
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setLoadingAuthor(false)
      })
    return () => {
      cancelled = true
    }
  }, [pendingRemoteFrom])

  const visible = pendingRemoteLayout !== null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ x: 350, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 350, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          role="alert"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[60] w-[320px] rounded-2xl bg-black/90 backdrop-blur-xl border border-brand-primary/40 shadow-2xl shadow-brand-primary/25 p-3"
        >
          <div className="flex items-start gap-2 mb-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/15 text-brand-primary flex-shrink-0">
              <Sparkles className="size-4" strokeWidth={2.2} />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-brand-primary mb-0.5">
                Sugestão do especialista
              </div>
              <div className="text-sm font-semibold text-white leading-tight">
                {loadingAuthor ? (
                  <span className="inline-flex items-center gap-1.5 text-white/70">
                    <Loader2 className="size-3 animate-spin" /> carregando…
                  </span>
                ) : authorName ? (
                  <>
                    <strong>{authorName}</strong> sugeriu mudança no seu cockpit
                  </>
                ) : (
                  'Mudança proposta no seu cockpit'
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-white/55 leading-snug mb-3">
            Aplica esse novo layout? Você pode reverter com Cmd+Z depois.
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={acceptRemoteSuggestion}
              className="flex-1 h-8 rounded-full flex items-center justify-center gap-1.5 bg-brand-primary text-black text-[11px] font-semibold hover:opacity-90 transition"
            >
              <Check className="size-3" strokeWidth={3} />
              Aceitar
            </button>
            <button
              onClick={rejectRemoteSuggestion}
              className="h-8 px-3 rounded-full text-[11px] text-white/65 hover:text-white hover:bg-white/8 transition inline-flex items-center gap-1"
            >
              <X className="size-3" strokeWidth={2.5} />
              Recusar
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
