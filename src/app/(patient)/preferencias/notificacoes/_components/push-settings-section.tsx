'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell } from 'lucide-react'
import { usePushSubscription } from '@/components/patient/push/use-push-subscription'

interface Props {
  initialOptIn: boolean
  initialCheckin: boolean
  initialStreak: boolean
  initialQuest: boolean
}

export function PushSettingsSection({ initialOptIn, initialCheckin, initialStreak, initialQuest }: Props) {
  const router = useRouter()
  const { permission, subscribe } = usePushSubscription()

  const [optIn, setOptIn] = useState(initialOptIn)
  const [checkin, setCheckin] = useState(initialCheckin)
  const [streak, setStreak] = useState(initialStreak)
  const [quest, setQuest] = useState(initialQuest)

  const handleMasterToggle = async () => {
    if (!optIn) {
      const res = await subscribe()
      if (res.ok) {
        setOptIn(true)
        router.refresh()
      } else {
        alert('Não foi possível ativar push notifications. Verifique permissões do navegador.')
      }
    } else {
      const res = await fetch('/api/push/unsubscribe', { method: 'POST', body: JSON.stringify({}) })
      if (res.ok) {
        setOptIn(false)
        router.refresh()
      }
    }
  }

  const handleSubToggle = async (key: 'checkin' | 'streak' | 'quest', value: boolean) => {
    const fieldMap: Record<string, string> = {
      checkin: 'push_checkin_reminder_enabled',
      streak: 'push_streak_at_risk_enabled',
      quest: 'push_quest_available_enabled',
    }
    const res = await fetch('/api/push/preferences', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ [fieldMap[key]]: value }),
    })
    if (res.ok) {
      if (key === 'checkin') setCheckin(value)
      else if (key === 'streak') setStreak(value)
      else if (key === 'quest') setQuest(value)
    }
  }

  return (
    <section className="apex-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Bell size={16} className="text-brand-primary" />
        <h3 className="font-syne text-base font-extrabold text-text-primary">Notificações push</h3>
      </div>

      {permission === 'unsupported' && (
        <p className="text-xs text-text-muted">
          Seu navegador não suporta push notifications. iOS Safari (PWA) e alguns navegadores antigos. No iPhone, use o Apexy via Safari + adicionar à tela inicial.
        </p>
      )}

      {permission === 'denied' && (
        <p className="text-xs text-brand-orange">
          Permissão de notificação foi negada. Vá nas configurações do navegador pra reativar.
        </p>
      )}

      <label className="flex items-center justify-between gap-3 cursor-pointer">
        <span className="text-sm text-text-primary">Receber notificações</span>
        <input
          type="checkbox"
          checked={optIn}
          onChange={handleMasterToggle}
          disabled={permission === 'unsupported' || permission === 'denied'}
          className="h-5 w-9 cursor-pointer"
        />
      </label>

      {optIn && (
        <div className="pl-2 space-y-3 border-l-2 border-brand-primary/30">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs text-text-muted">Lembrete de check-in</span>
            <input type="checkbox" checked={checkin} onChange={(e) => handleSubToggle('checkin', e.target.checked)} />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs text-text-muted">Streak em risco</span>
            <input type="checkbox" checked={streak} onChange={(e) => handleSubToggle('streak', e.target.checked)} />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs text-text-muted">Missão disponível</span>
            <input type="checkbox" checked={quest} onChange={(e) => handleSubToggle('quest', e.target.checked)} />
          </label>
        </div>
      )}
    </section>
  )
}
