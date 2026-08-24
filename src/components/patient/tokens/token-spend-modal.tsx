'use client'

// src/components/patient/tokens/token-spend-modal.tsx
//
// Modal contextual oferecido quando o paciente tenta usar uma feature de IA
// e bate o limite gratuito (Nutri msg, foto-refeição, regen plano). O caller
// dispara a request original, recebe 429 com `spend_option`, e renderiza este
// modal. Onde:
//
//   balance >= cost  → CTA primária "Usar X tokens" → onConfirm()
//   balance < cost   → CTA primária "Como ganhar tokens" → /conquistas/tokens
//
// Acessibilidade: role=dialog, aria-modal, fecha no Esc, foco inicial no
// primeiro botão de ação para que o teclado funcione mesmo sem focus trap
// completo (o conteúdo do modal é apenas 2 botões + título — escopo trivial).

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Coins } from 'lucide-react'
import Link from 'next/link'

export type SpendFeature = 'nutri_msg' | 'photo_meal' | 'plan_regen'

interface Props {
  open: boolean
  feature: SpendFeature
  cost: number
  balance: number
  onConfirm: () => Promise<void>
  onCancel: () => void
}

export const FEATURE_LABELS: Record<
  SpendFeature,
  { title: string; desc: (cost: number) => string }
> = {
  nutri_msg: {
    title: 'Continuar a conversa com a Nutri',
    desc: (cost) =>
      `Você atingiu o limite diário de mensagens grátis. Use ${cost} ${cost === 1 ? 'token' : 'tokens'} pra continuar agora.`,
  },
  photo_meal: {
    title: 'Analisar foto da refeição',
    desc: (cost) => `Use ${cost} tokens pra liberar 1 análise de foto agora.`,
  },
  plan_regen: {
    title: 'Regenerar plano alimentar',
    desc: (cost) =>
      `Use ${cost} tokens pra gerar um novo plano sem esperar o cooldown.`,
  },
}

export function TokenSpendModal({
  open,
  feature,
  cost,
  balance,
  onConfirm,
  onCancel,
}: Props) {
  const [busy, setBusy] = useState(false)
  const sufficient = balance >= cost
  const label = FEATURE_LABELS[feature]
  const primaryRef = useRef<HTMLButtonElement | null>(null)
  const linkRef = useRef<HTMLAnchorElement | null>(null)

  useEffect(() => {
    if (!open) return
    // Focus na CTA primária quando abre, para permitir Enter sem mouse.
    const target = sufficient ? primaryRef.current : linkRef.current
    target?.focus()
  }, [open, sufficient])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!busy) onCancel()
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="token-spend-modal-title"
            aria-describedby="token-spend-modal-desc"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-app-bg2 border border-[var(--color-border)] rounded-cardLg p-6 max-w-sm w-full"
          >
            <h3
              id="token-spend-modal-title"
              className="text-lg font-syne font-extrabold text-text-primary"
            >
              {label.title}
            </h3>
            <p
              id="token-spend-modal-desc"
              className="text-sm text-text-muted mt-2 leading-relaxed"
            >
              {label.desc(cost)}
            </p>

            <div className="flex items-center justify-between mt-4 p-3 rounded-card bg-[var(--material-control)] border border-[var(--color-border)]">
              <div className="flex items-center gap-2 text-sm text-text-primary">
                <Coins size={16} className="text-brand-teal" aria-hidden="true" />
                Custo
              </div>
              <div className="font-semibold text-text-primary tabular-nums">
                {cost} {cost === 1 ? 'token' : 'tokens'}
              </div>
            </div>

            <div className="text-xs text-text-muted mt-2">
              Saldo atual:{' '}
              <span className="tabular-nums font-medium text-text-primary">
                {balance}
              </span>
            </div>

            <div className="flex gap-2 mt-5">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="flex-1 px-4 py-2.5 rounded-card border border-[var(--color-border)] text-sm font-syne font-semibold text-text-primary hover:bg-[var(--material-active)] transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              {sufficient ? (
                <button
                  ref={primaryRef}
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    if (busy) return
                    setBusy(true)
                    try {
                      await onConfirm()
                    } finally {
                      setBusy(false)
                    }
                  }}
                  className="flex-1 px-4 py-2.5 rounded-card bg-brand-primary text-on-primary text-sm font-syne font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {busy ? 'Usando…' : `Usar ${cost} ${cost === 1 ? 'token' : 'tokens'}`}
                </button>
              ) : (
                <Link
                  ref={linkRef}
                  href="/conquistas/tokens"
                  className="flex-1 px-4 py-2.5 rounded-card bg-brand-primary text-on-primary text-sm font-syne font-bold text-center hover:opacity-90 transition-opacity"
                >
                  Como ganhar tokens
                </Link>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
