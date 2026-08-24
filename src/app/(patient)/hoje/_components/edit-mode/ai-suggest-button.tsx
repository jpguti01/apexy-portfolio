'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, Loader2, Check, X } from 'lucide-react'
import { useState } from 'react'
import { useEditMode } from './edit-mode-provider'
import { getPreset, type PresetId } from '@/lib/cockpit/edit-mode'

interface SuggestResult {
  presetId: PresetId
  reason: string
}

/**
 * "Apex sugere" — botão IA no pill superior que analisa comportamento
 * e recomenda preset. Power user pode aceitar/recusar.
 *
 * Custo: ~$0.001 por sugestão (Haiku 4-5).
 */
export function AISuggestButton() {
  const { applyPreset } = useEditMode()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SuggestResult | null>(null)
  const [err, setErr] = useState<string | null>(null)

  async function handleSuggest() {
    setLoading(true)
    setErr(null)
    try {
      const res = await fetch('/api/dashboard-layout/suggest', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message ?? data.error ?? 'falha')
      setResult(data as SuggestResult)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  function handleAccept() {
    if (!result) return
    applyPreset(result.presetId)
    setResult(null)
  }

  return (
    <>
      <button
        onClick={handleSuggest}
        disabled={loading}
        aria-label="Sugestão IA de layout"
        title="Apex IA sugere um layout baseado no seu uso"
        className="
          h-7 px-2.5 rounded-full
          flex items-center gap-1.5
          text-[11px] font-medium
          text-brand-primary bg-brand-primary/10 hover:bg-brand-primary/20
          transition disabled:opacity-50
        "
      >
        {loading ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Sparkles className="size-3.5" strokeWidth={2.5} />
        )}
        <span className="hidden sm:inline">Apex sugere</span>
      </button>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ y: -16, opacity: 0, scale: 0.94 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -16, opacity: 0, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="
              fixed top-20 left-1/2 -translate-x-1/2 z-[65]
              w-[320px]
              rounded-2xl
              bg-black/90 backdrop-blur-xl
              border border-brand-primary/40
              shadow-2xl shadow-brand-primary/20
              p-3
            "
          >
            <div className="flex items-start gap-2 mb-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/15 text-brand-primary flex-shrink-0">
                <Sparkles className="size-4" strokeWidth={2.2} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider text-brand-primary mb-0.5">
                  Apex IA sugere
                </div>
                <div className="text-sm font-semibold text-white leading-tight">
                  Preset {getPreset(result.presetId)?.name ?? result.presetId}
                </div>
              </div>
              <button onClick={() => setResult(null)} className="text-white/40 hover:text-white/80">
                <X className="size-4" strokeWidth={2.5} />
              </button>
            </div>
            <p className="text-[11px] text-white/65 leading-snug mb-3">{result.reason}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleAccept}
                className="flex-1 h-8 rounded-full flex items-center justify-center gap-1.5 bg-brand-primary text-black text-[11px] font-semibold hover:opacity-90 transition"
              >
                <Check className="size-3" strokeWidth={3} />
                Aplicar
              </button>
              <button
                onClick={() => setResult(null)}
                className="h-8 px-3 rounded-full text-[11px] text-white/65 hover:text-white hover:bg-white/8 transition"
              >
                Recusar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {err && (
        <span className="hidden">{err}</span>
      )}
    </>
  )
}
