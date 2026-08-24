'use client'

import { useEffect, useState } from 'react'
import { Trophy, X } from 'lucide-react'
import type { QuestForUI } from '@/lib/quests'

interface Props {
  quest: QuestForUI
}

export function QuestToast({ quest }: Props) {
  const [visible, setVisible] = useState(false)
  const today = new Date().toISOString().split('T')[0]
  const storageKey = `quest:toast-seen:${today}:${quest.id}`

  useEffect(() => {
    try {
      if (localStorage.getItem(storageKey) === '1') return
      const t = setTimeout(() => setVisible(true), 1500)
      return () => clearTimeout(t)
    } catch {}
  }, [storageKey])

  const dismiss = () => {
    setVisible(false)
    try { localStorage.setItem(storageKey, '1') } catch {}
  }

  if (!visible) return null

  return (
    <div className="fixed inset-x-4 bottom-24 z-[55] max-w-[360px] cockpit-primary-panel p-4 shadow-2xl md:inset-x-auto md:bottom-auto md:right-8 md:top-56">
      <button
        onClick={dismiss}
        aria-label="Fechar"
        className="absolute top-2 right-2 text-text-faint hover:text-text-muted"
      >
        <X size={14} />
      </button>
      <div className="flex items-center gap-2 mb-2">
        <Trophy size={14} className="text-amber-400" />
        <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted">
          Sua missão de hoje
        </p>
      </div>
      <p className="font-syne text-base font-extrabold text-text-primary leading-tight">
        {quest.title}
      </p>
      <p className="text-[11px] text-text-muted leading-snug mt-1">
        {quest.description}
      </p>
      <p className="text-[11px] font-syne font-bold text-brand-primary mt-2">
        +{quest.rewardTokens} tokens
      </p>
    </div>
  )
}
