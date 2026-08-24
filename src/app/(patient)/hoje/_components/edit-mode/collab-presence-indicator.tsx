'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Eye } from 'lucide-react'
import type { CollabParticipant } from '@/lib/cockpit/collab/use-dashboard-collab'

interface Props {
  others: CollabParticipant[]
  status: 'idle' | 'connecting' | 'subscribed' | 'error'
}

/**
 * Indicador "Marina conectada" — pill flutuante quando specialist está
 * vendo seu cockpit em real-time. Aparece próximo ao pill superior, mas
 * NÃO sobrepõe (offset top + esquerda).
 *
 * Visual: avatar circular (ou initials) + nome + dot lime pulsante.
 */
export function CollabPresenceIndicator({ others, status }: Props) {
  const visible = status === 'subscribed' && others.length > 0

  function initials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('')
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: -40, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -40, opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          role="status"
          aria-live="polite"
          className="
            fixed top-4 left-4 z-[59]
            flex items-center gap-2
            rounded-full
            bg-black/75 backdrop-blur-xl
            border border-brand-primary/40
            shadow-2xl shadow-brand-primary/20
            px-2.5 py-1.5
            max-w-[min(calc(100vw-2rem),320px)]
          "
        >
          {/* Avatars stack */}
          <div className="flex -space-x-2">
            {others.slice(0, 3).map((p) => (
              <span
                key={p.profile_id}
                className="
                  relative h-7 w-7 rounded-full
                  bg-brand-primary/15 border-2 border-black
                  flex items-center justify-center
                  text-[10px] font-bold text-brand-primary
                  overflow-hidden
                "
                title={`${p.name} (${p.role})`}
              >
                {p.avatar_url ? (
                  <img src={p.avatar_url} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  initials(p.name)
                )}
              </span>
            ))}
          </div>

          {/* Status text */}
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-wider text-brand-primary flex items-center gap-1">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inset-0 rounded-full bg-brand-primary animate-ping opacity-60" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-brand-primary" />
              </span>
              Co-edit ao vivo
            </span>
            <span className="text-[11px] text-white/90 truncate max-w-[180px]">
              {others.length === 1
                ? `${others[0].name} conectado`
                : `${others.length} pessoas`}
            </span>
          </div>

          <Eye className="size-3.5 text-white/40 ml-1" aria-hidden />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
