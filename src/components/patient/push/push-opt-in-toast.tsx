'use client'

import { useEffect, useState } from 'react'
import { Bell, BellRing, X, Check, Clock, Flame, Utensils, type LucideIcon } from 'lucide-react'
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge'
import { usePushSubscription } from './use-push-subscription'

interface Props {
  show: boolean
}

type Stage = 'explainer' | 'success' | 'denied' | 'closed'

const STORAGE_KEY = 'push:opt-in-prompted'

function MockNotificationCard({
  icon: Icon,
  tone,
  title,
  body,
}: {
  icon: LucideIcon
  tone: ApexyIconTone
  title: string
  body: string
}) {
  return (
    <div className="bg-app-bg3 border border-border-strong rounded-card px-3 py-2 flex items-start gap-2">
      <ApexyIconBadge icon={Icon} tone={tone} size="xs" active />
      <div className="min-w-0">
        <p className="text-[11px] font-bold text-text-primary truncate">{title}</p>
        <p className="text-[10px] text-text-muted truncate">{body}</p>
      </div>
    </div>
  )
}

export function PushOptInToast({ show }: Props) {
  const { permission, state, subscribe } = usePushSubscription()
  const [stage, setStage] = useState<Stage>('closed')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') return
    } catch {}
    if (permission !== 'default') return
    const t = setTimeout(() => setStage('explainer'), 1200)
    return () => clearTimeout(t)
  }, [show, permission])

  // Auto-close success/denied
  useEffect(() => {
    if (stage !== 'success' && stage !== 'denied') return
    const t = setTimeout(() => setStage('closed'), 5000)
    return () => clearTimeout(t)
  }, [stage])

  const handleAccept = async () => {
    setSubmitting(true)
    const res = await subscribe()
    setSubmitting(false)
    try { localStorage.setItem(STORAGE_KEY, '1') } catch {}
    if (res.ok) {
      setStage('success')
    } else {
      setStage('denied')
    }
  }

  const handleDismiss = () => {
    try { localStorage.setItem(STORAGE_KEY, '1') } catch {}
    setStage('closed')
  }

  if (stage === 'closed') return null
  if (state === 'unknown' || state === 'subscribed') return null

  const baseShell =
    'fixed bottom-24 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:max-w-sm z-[60] apex-card p-4 shadow-2xl'

  if (stage === 'success') {
    return (
      <div className={`${baseShell} border border-brand-primary/40 bg-brand-primary/5 unlock-glow`}>
        <div className="flex items-start gap-3">
          <BellRing size={20} className="text-brand-primary flex-shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1">
            <p className="font-syne text-sm font-bold text-text-primary mb-1">
              <Check size={12} className="inline mr-1 text-brand-primary" />
              Tudo certo!
            </p>
            <p className="text-xs text-text-muted leading-snug">
              Vai chegar lembrete em até 24h. Ajusta tudo em Preferências.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (stage === 'denied') {
    return (
      <div className={`${baseShell} border border-border-strong`}>
        <div className="flex items-start gap-3">
          <Clock size={20} className="text-text-muted flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-syne text-sm font-bold text-text-primary mb-1">
              Sem problema
            </p>
            <p className="text-xs text-text-muted leading-snug">
              Você pode ativar depois em Preferências → Notificações.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // explainer
  return (
    <div className={`${baseShell} border border-brand-primary/20`}>
      <button
        onClick={handleDismiss}
        aria-label="Fechar"
        className="absolute top-2 right-2 text-text-faint hover:text-text-muted"
      >
        <X size={14} />
      </button>
      <div className="flex items-start gap-3">
        <Bell size={20} className="text-brand-primary flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-syne text-sm font-bold text-text-primary mb-1">
            Lembretes inteligentes?
          </p>
          <p className="text-xs text-text-muted leading-snug mb-3">
            Algumas notificações que vão chegar:
          </p>
          <div className="space-y-1.5 mb-3">
            <MockNotificationCard
              icon={Flame}
              tone="orange"
              title="Sua streak de 12 dias termina em 2h"
              body="Faça check-in pra preservar"
            />
            <MockNotificationCard
              icon={Utensils}
              tone="lime"
              title="Quase 13h — almoço programado"
              body="380kcal, 30g proteína"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAccept}
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center bg-brand-primary text-on-primary font-syne text-xs font-bold py-2 rounded-card hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {submitting ? 'Ativando...' : 'Ativar'}
            </button>
            <button
              onClick={handleDismiss}
              disabled={submitting}
              className="px-3 text-xs text-text-muted hover:text-text-primary transition-colors disabled:opacity-50"
            >
              Agora não
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
