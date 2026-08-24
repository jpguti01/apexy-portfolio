'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trophy, X, Check } from 'lucide-react'
import type { QuestForUI } from '@/lib/quests'

interface Props {
  quest: QuestForUI
}

const DIFFICULTY_LABELS: Record<QuestForUI['difficulty'], { label: string; color: string }> = {
  easy: { label: 'Fácil', color: 'text-brand-primary' },
  medium: { label: 'Média', color: 'text-amber-400' },
  hard: { label: 'Difícil', color: 'text-red-400' },
}

export function QuestPanel({ quest }: Props) {
  const router = useRouter()
  const [skipping, setSkipping] = useState(false)
  const isCompleted = quest.status === 'completed'
  const diff = DIFFICULTY_LABELS[quest.difficulty]

  const handleSkip = async () => {
    if (!confirm('Passar essa missão? Ela some hoje, sem prejuízo. Próxima quest virá amanhã.')) return
    setSkipping(true)
    const res = await fetch('/api/quests/skip', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ questId: quest.id }),
    })
    setSkipping(false)
    if (res.ok) router.refresh()
  }

  return (
    <div
      data-design="2.0"
      className={`cockpit-primary-panel p-4 h-full transition-all duration-300 ${
        isCompleted
          ? 'border-brand-primary-soft-40 bg-brand-primary-soft-10 shadow-[0_0_24px_-8px] shadow-brand-primary/30'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy
            size={14}
            className={`flex-shrink-0 ${isCompleted ? 'text-brand-primary animate-pulse' : 'text-amber-400'}`}
          />
          <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted">
            Missão de hoje
          </p>
        </div>
        <span className={`text-[10px] font-bold uppercase tracking-wide ${diff.color}`}>
          {diff.label}
        </span>
      </div>

      <p className="font-syne text-base font-extrabold text-text-primary leading-tight mb-1">
        {quest.title}
      </p>
      <p className="text-[11px] text-text-muted leading-snug mb-3">
        {quest.description}
      </p>

      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-syne font-bold text-brand-primary">
          +{quest.rewardTokens} tokens
        </span>

        {isCompleted ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-primary">
            <Check size={12} className="animate-[scale-in_400ms_ease-out]" />
            Completada
          </span>
        ) : (
          <button
            onClick={handleSkip}
            disabled={skipping}
            className="inline-flex items-center gap-1 text-[10px] text-text-faint hover:text-text-muted transition-colors disabled:opacity-50"
          >
            <X size={11} /> {skipping ? 'Passando...' : 'Passar'}
          </button>
        )}
      </div>
    </div>
  )
}
