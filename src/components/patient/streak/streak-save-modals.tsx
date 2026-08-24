'use client'

import { useEffect } from 'react'
import { Shield, X, Flame } from 'lucide-react'

interface ExplainerProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  costTokens: number
  tokensBalance: number
  submitting: boolean
}

export function StreakSaveExplainerModal({
  open,
  onClose,
  onConfirm,
  costTokens,
  tokensBalance,
  submitting,
}: ExplainerProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const canAfford = tokensBalance >= costTokens

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-app-bg/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="apex-card max-w-sm w-full p-5 border border-amber-400/30 bg-app-bg2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-amber-400/15 flex items-center justify-center">
              <Shield size={16} className="text-amber-400" />
            </div>
            <h2 className="font-syne text-lg font-extrabold text-text-primary">
              Salvar streak?
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="text-text-faint hover:text-text-muted"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-sm text-text-muted leading-relaxed mb-4">
          Use {costTokens} tokens pra preservar sua streak quando errar um
          check-in. Você fica protegido por 1 dia.
        </p>

        <div className="flex items-center justify-between text-xs text-text-faint border-t border-white/5 pt-3 mb-4">
          <span>Saldo atual</span>
          <span className={`font-mono font-bold ${canAfford ? 'text-text-primary' : 'text-brand-red'}`}>
            {tokensBalance} tokens
          </span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm font-bold text-text-muted hover:text-text-primary border border-border-strong rounded-card transition"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={submitting || !canAfford}
            className="flex-1 px-4 py-2 text-sm font-bold bg-amber-400 text-app-bg rounded-card hover:opacity-90 transition disabled:opacity-50"
          >
            {submitting ? 'Salvando...' : !canAfford ? 'Tokens insuf.' : 'Salvar streak'}
          </button>
        </div>
      </div>
    </div>
  )
}

interface SuccessProps {
  open: boolean
  onClose: () => void
  savesRemaining: number
}

export function StreakSaveSuccessToast({
  open,
  onClose,
  savesRemaining,
}: SuccessProps) {
  useEffect(() => {
    if (!open) return
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[90] pointer-events-none">
      <div className="apex-card pointer-events-auto px-5 py-3 flex items-center gap-3 border border-amber-400/40 bg-amber-400/10 backdrop-blur-md unlock-glow shadow-2xl">
        <Flame size={20} className="text-amber-400 animate-pulse" />
        <div>
          <p className="font-syne font-extrabold text-text-primary text-sm">
            Streak salvo!
          </p>
          <p className="text-[11px] text-text-muted">
            {savesRemaining > 0
              ? `${savesRemaining} ${savesRemaining === 1 ? 'save' : 'saves'} restante${savesRemaining === 1 ? '' : 's'} este mês`
              : 'Foi seu último save do mês'}
          </p>
        </div>
      </div>
    </div>
  )
}
