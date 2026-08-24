'use client'

import { useState, useTransition, useEffect, useCallback } from 'react'
import { Share2, Check, Globe, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { setProfileVisibilityAction } from '../actions'

interface Props {
  userId: string
  initialIsPublic: boolean
}

export function ShareProfileButton({ userId, initialIsPublic }: Props) {
  const [isPublic, setIsPublic] = useState(initialIsPublic)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(t)
  }, [copied])

  const profileUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/atleta/${userId}`
    : `/atleta/${userId}`

  const doShare = useCallback(async () => {
    if (typeof window === 'undefined') return
    const text = 'Veja meu perfil no Apexy'
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title: 'Apexy', text, url: profileUrl })
        return
      } catch {
        // fallback
      }
    }
    try {
      await navigator.clipboard.writeText(profileUrl)
      setCopied(true)
    } catch {
      window.prompt('Copie o link:', profileUrl)
    }
  }, [profileUrl])

  const handleClick = () => {
    if (isPublic) {
      void doShare()
      return
    }
    setOpen(true)
  }

  const enableAndShare = () => {
    startTransition(async () => {
      const res = await setProfileVisibilityAction(true)
      if (res.ok) {
        setIsPublic(true)
        setOpen(false)
        await doShare()
      }
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-9 h-9 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
        aria-label="Compartilhar perfil"
        title={isPublic ? 'Compartilhar perfil' : 'Tornar perfil público e compartilhar'}
      >
        {copied ? (
          <Check size={15} className="text-brand-primary" />
        ) : (
          <Share2 size={15} />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 10, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm bg-app-bg2 border border-[var(--color-border)] rounded-2xl p-6 relative"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted"
                aria-label="Fechar"
              >
                <X size={16} />
              </button>

              <div className="w-12 h-12 rounded-2xl border border-brand-primary-soft-30 flex items-center justify-center mb-4" style={{ background: "linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.20), rgba(156,200,74,0.15))" }}>
                <Globe size={20} className="text-brand-primary" />
              </div>

              <h3 className="font-syne text-lg font-extrabold text-text-primary mb-1">
                Tornar perfil público?
              </h3>
              <p className="text-[13px] text-text-muted leading-relaxed mb-5">
                Qualquer pessoa com o link poderá ver suas estatísticas semanais e seus
                últimos treinos. Você pode reverter a qualquer momento.
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 text-[13px] font-medium text-text-muted border border-[var(--color-border)] rounded-full py-2.5 hover:bg-[var(--material-control)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={enableAndShare}
                  disabled={isPending}
                  className="flex-1 text-[13px] font-syne font-bold bg-brand-primary text-on-primary rounded-full py-2.5 disabled:opacity-60 active:scale-[0.97] transition-transform"
                >
                  {isPending ? 'Ativando…' : 'Ativar e compartilhar'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
