'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ExternalLink, Loader2 } from 'lucide-react'
import { ChatExperience } from './chat-experience'
import { ApexInboxTab } from '@/components/apex-proactive/apex-inbox-tab'
import { useApexEvents } from '@/components/apex-proactive/hooks/use-apex-events'

interface SessionData {
  patientId: string
  name: string
  tier: 'free' | 'pro' | 'master'
  freeUsed: number
  freeLimit: number
  goal: string | null
  targetWeightKg: number | null
  todayCheckin: {
    weight_kg: number | null
    water_ml: number | null
    trained: boolean | null
    mood: number | null
  } | null
  history: Array<{ id: string; role: string; content: string; created_at: string }>
}

type ActiveTab = 'chat' | 'inbox'

export function ApexDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [session, setSession] = useState<SessionData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat')
  const { unreadCount } = useApexEvents()

  useEffect(() => {
    if (!open || session) return
    setLoading(true)
    setError(null)
    fetch('/api/nutri/session')
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json()
      })
      .then((data) => setSession(data))
      .catch(() => setError('Não foi possível carregar o Apex. Tente novamente.'))
      .finally(() => setLoading(false))
  }, [open, session])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[55] bg-black/45 backdrop-blur-[6px]"
          />

          <motion.aside
            role="dialog"
            aria-label="Chat Apex"
            initial={{ y: '100%', opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.5 }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            className="fixed z-[58] material-bar flex flex-col md:hidden inset-x-0 bottom-0 rounded-t-[28px]"
            style={{ height: '88vh', paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <DrawerHandle />
            <DrawerHeader name={session?.name} tier={session?.tier} freeUsed={session?.freeUsed} freeLimit={session?.freeLimit} onClose={onClose} />
            <DrawerTabs activeTab={activeTab} onTabChange={setActiveTab} unreadCount={unreadCount} />
            <DrawerBody loading={loading} error={error} session={session} activeTab={activeTab} />
          </motion.aside>

          <motion.aside
            role="dialog"
            aria-label="Chat Apex"
            initial={{ x: '100%', opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.5 }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            className="fixed z-[58] material-sidebar hidden md:flex flex-col right-0 top-0 bottom-0 w-[480px] max-w-[90vw]"
          >
            <DrawerHeader name={session?.name} tier={session?.tier} freeUsed={session?.freeUsed} freeLimit={session?.freeLimit} onClose={onClose} />
            <DrawerTabs activeTab={activeTab} onTabChange={setActiveTab} unreadCount={unreadCount} />
            <DrawerBody loading={loading} error={error} session={session} activeTab={activeTab} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

function DrawerHandle() {
  return (
    <div className="flex justify-center pt-2 pb-1 flex-shrink-0">
      <div className="w-10 h-1 rounded-full bg-[var(--color-border-mid)]" />
    </div>
  )
}

function DrawerHeader({
  tier, freeUsed, freeLimit, onClose,
}: {
  name?: string; tier?: string; freeUsed?: number; freeLimit?: number; onClose: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-3 border-b border-[var(--color-hairline)] flex-shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-brand-accent to-brand-teal flex items-center justify-center flex-shrink-0">
          <span className="font-syne font-extrabold text-[15px] text-app-bg">A</span>
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-brand-accent border-2 border-app-bg2" />
        </div>
        <div className="min-w-0">
          <p className="font-syne font-extrabold text-[15px] text-text-primary leading-tight">Apex</p>
          <p className="text-[11px] text-text-muted leading-tight">
            {tier === 'free' && freeLimit != null
              ? `${Math.max(0, freeLimit - (freeUsed ?? 0))} mensagens grátis hoje`
              : 'Assistente sempre disponível'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <Link
          href="/suporte"
          onClick={onClose}
          aria-label="Abrir em tela cheia"
          className="p-2 rounded-lg hover:bg-[var(--material-active)] text-text-muted hover:text-text-primary transition-colors"
        >
          <ExternalLink size={16} />
        </Link>
      </div>
    </div>
  )
}

function DrawerTabs({
  activeTab, onTabChange, unreadCount,
}: {
  activeTab: ActiveTab; onTabChange: (t: ActiveTab) => void; unreadCount: number
}) {
  return (
    <div className="flex items-center gap-1 px-3 pt-2 pb-2 border-b border-[var(--color-hairline)] flex-shrink-0">
      <button
        onClick={() => onTabChange('chat')}
        className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
          activeTab === 'chat'
            ? 'bg-[var(--material-active)] text-text-primary'
            : 'text-text-muted hover:text-text-primary hover:bg-[var(--material-control)]'
        }`}
      >
        Chat
      </button>
      <button
        onClick={() => onTabChange('inbox')}
        className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
          activeTab === 'inbox'
            ? 'bg-[var(--material-active)] text-text-primary'
            : 'text-text-muted hover:text-text-primary hover:bg-[var(--material-control)]'
        }`}
      >
        Caixa
        {unreadCount > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  )
}

function DrawerBody({
  loading, error, session, activeTab,
}: {
  loading: boolean; error: string | null; session: SessionData | null; activeTab: ActiveTab
}) {
  // Estados de chat (loading/error/sem sessao) so se sobrepoem quando a aba ativa e o chat.
  // Quando a aba ativa e a Caixa, mostramos a inbox mesmo se a sessao do chat ainda esta carregando.
  if (activeTab === 'chat' && loading && !session) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 size={24} className="text-text-muted animate-spin" />
      </div>
    )
  }
  if (activeTab === 'chat' && error) {
    return (
      <div className="flex-1 flex items-center justify-center px-6">
        <p className="text-sm text-text-muted text-center">{error}</p>
      </div>
    )
  }

  return (
    <>
      {session && (
        <div className={activeTab === 'chat' ? 'flex-1 flex flex-col min-h-0' : 'hidden'}>
          <ChatExperience
            patientId={session.patientId}
            name={session.name}
            tier={session.tier}
            used={session.freeUsed}
            dailyLimit={session.freeLimit}
            todayCheckin={session.todayCheckin}
            goal={session.goal}
            initialHistory={session.history}
          />
        </div>
      )}
      <div className={activeTab === 'inbox' ? 'flex-1 overflow-y-auto min-h-0' : 'hidden'}>
        <ApexInboxTab />
      </div>
    </>
  )
}
