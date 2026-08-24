'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, UserPlus, Heart, MessageCircle } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'

interface IncomingNotification {
  id: string
  type: string
  actor_id: string
}

interface ToastState {
  id: string
  type: string
  actorName: string
  actorAvatar: string | null
}

interface Props {
  profileId: string
  initialUnread: number
}

export function RealtimeBell({ profileId, initialUnread }: Props) {
  const router = useRouter()
  const [unread, setUnread] = useState(initialUnread)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    setUnread(initialUnread)
  }, [initialUnread])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`notifications:${profileId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${profileId}`,
        },
        async payload => {
          const n = payload.new as IncomingNotification
          setUnread(c => c + 1)

          const { data: actor } = await supabase
            .from('profiles')
            .select('name, avatar_url')
            .eq('id', n.actor_id)
            .maybeSingle()

          setToast({
            id: n.id,
            type: n.type,
            actorName: actor?.name ?? 'Atleta',
            actorAvatar: actor?.avatar_url ?? null,
          })

          router.refresh()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [profileId, router])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(t)
  }, [toast])

  const display = unread > 9 ? '9+' : String(unread)

  return (
    <>
      <Link
        href="/voce/notificacoes"
        className="relative w-9 h-9 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
        aria-label={unread > 0 ? `Notificações (${unread} não lidas)` : 'Notificações'}
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-brand-primary text-on-primary text-[9px] font-bold flex items-center justify-center border border-[var(--color-bg)]">
            {display}
          </span>
        )}
      </Link>

      <AnimatePresence>
        {toast && <BellToast key={toast.id} toast={toast} onClose={() => setToast(null)} />}
      </AnimatePresence>
    </>
  )
}

function BellToast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  const Icon = toast.type === 'follow' ? UserPlus
    : toast.type === 'like' ? Heart
    : MessageCircle
  const iconClass = toast.type === 'like'
    ? 'text-pink-400 bg-pink-500/10 border-pink-500/30'
    : toast.type === 'comment'
    ? 'text-[#9cc84a] bg-[#9cc84a]/10 border-[#9cc84a]/30'
    : 'text-brand-primary bg-brand-primary-soft-10 border-brand-primary-soft-30'

  const message = toast.type === 'follow' ? 'começou a te seguir'
    : toast.type === 'like' ? 'curtiu seu treino'
    : 'comentou no seu treino'

  function getInitials(name: string): string {
    return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="fixed top-4 right-4 z-[70]"
    >
      <Link
        href="/voce/notificacoes"
        onClick={onClose}
        className="flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl bg-app-bg2 border border-[var(--color-border)] shadow-2xl backdrop-blur-md max-w-sm hover:border-[var(--color-border-mid)] transition-colors"
      >
        <div className="relative flex-shrink-0">
          {toast.actorAvatar ? (

            <img
              src={toast.actorAvatar}
              alt={toast.actorName}
              className="w-10 h-10 rounded-full object-cover border border-[var(--color-border)]"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center">
              <span className="font-syne font-extrabold text-brand-primary text-[11px]">
                {getInitials(toast.actorName)}
              </span>
            </div>
          )}
          <div className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border ${iconClass} flex items-center justify-center bg-app-bg`}>
            <Icon size={9} />
          </div>
        </div>
        <p className="text-sm text-text-primary min-w-0">
          <span className="font-semibold">{toast.actorName}</span>{' '}
          <span className="text-text-muted">{message}</span>
        </p>
      </Link>
    </motion.div>
  )
}
