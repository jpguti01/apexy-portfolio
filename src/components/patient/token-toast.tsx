'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Coins } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TokenToastData {
  /**
   * `'token'`  - bronze-style toast usado em ganhos recorrentes.
   * `'token_first'` - 1ª vez do usuário, inclui CTA e marca em localStorage.
   *
   * O provider faz o degrade `token_first → token` automaticamente caso o
   * usuário já tenha visto o primeiro; o componente em si só recebe o
   * `kind` que de fato deve renderizar.
   */
  kind: 'token' | 'token_first'
  delta: number
  reasonLabel: string
}

interface TokenToastProps {
  data: TokenToastData
  onDismiss: () => void
}

const FIRST_SEEN_KEY = 'apex_token_first_seen'

export function markTokenFirstSeen(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(FIRST_SEEN_KEY, 'true')
    }
  } catch {
    // localStorage indisponível (privacy mode etc.) — silencioso por design.
  }
}

export function hasTokenFirstBeenSeen(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false
    return window.localStorage.getItem(FIRST_SEEN_KEY) === 'true'
  } catch {
    return false
  }
}

export function TokenToast({ data, onDismiss }: TokenToastProps) {
  const isFirst = data.kind === 'token_first'
  // First-toast fica mais tempo (5s) pra dar chance de ler o CTA.
  const duration = isFirst ? 5000 : 3000

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isFirst) markTokenFirstSeen()
      onDismiss()
    }, duration)
    return () => clearTimeout(timer)
  }, [duration, isFirst, onDismiss])

  useEffect(() => {
    const vibrationEnabled = localStorage.getItem('apex_vibration_enabled') !== 'false'
    if (vibrationEnabled && navigator.vibrate) {
      navigator.vibrate(50)
    }
  }, [])

  const handleClick = () => {
    if (isFirst) markTokenFirstSeen()
    onDismiss()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className={cn(
        'pointer-events-auto flex items-center gap-3 rounded-cardLg border p-4 shadow-2xl backdrop-blur-md cursor-pointer relative',
        'bg-app-bg2/90 border-border-strong min-w-[280px]'
      )}
      onClick={handleClick}
      role="status"
      aria-live="polite"
    >
      <div className="flex-shrink-0 p-2.5 rounded-xl bg-brand-accent/15 text-brand-accent">
        <Coins size={22} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-syne text-sm font-bold text-text-primary truncate">
          +{data.delta} tokens
        </p>
        <p className="text-xs text-text-muted truncate">{data.reasonLabel}</p>
        {isFirst && (
          <Link
            href="/conquistas/tokens"
            onClick={(e) => {
              e.stopPropagation()
              markTokenFirstSeen()
              onDismiss()
            }}
            className="mt-1 inline-block text-xs font-semibold text-brand-accent hover:underline"
          >
            Saiba mais →
          </Link>
        )}
      </div>
      <span className="font-syne text-xs font-bold flex-shrink-0 text-brand-accent">
        +{data.delta}
      </span>
    </motion.div>
  )
}
