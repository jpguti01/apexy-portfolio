'use client'

import { createElement, useState } from 'react'
import { Lock, Share2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Achievement, UnlockedAchievement } from '@/types/achievements'
import * as LucideIcons from 'lucide-react'
import { DifficultyBadge } from './difficulty-badge'
import { AchievementProofModal } from './achievement-proof-modal'

function getIcon(name: string) {
  const formatted = name
    .split('-')
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join('') as keyof typeof LucideIcons
  const Icon = LucideIcons[formatted] as unknown
  if (typeof Icon === 'function') return Icon as React.ComponentType<{ size?: number; className?: string }>
  return LucideIcons.Trophy
}

interface CardProps {
  achievement: Achievement
  unlocked?: UnlockedAchievement
  onShare?: (achievement: Achievement) => void
  /** Progresso atual em direção à conquista (só faz sentido em locked). */
  progress?: { current: number; target: number }
  /**
   * Path opcional pra arte custom (PNG em public/badges/ultras/{slug}.png).
   * Quando ausente, fallback pro Lucide icon. API existe pra Fase 4
   * quando arte real chegar.
   */
  customArt?: string
}

const difficultyStyles: Record<string, {
  icon: string
  border: string
}> = {
  facil:   { icon: 'bg-stone-500/15 text-stone-300',   border: 'border-stone-500/25' },
  normal:  { icon: 'bg-sky-500/15 text-sky-300',       border: 'border-sky-500/25' },
  medio:   { icon: 'bg-amber-500/15 text-amber-300',   border: 'border-amber-500/25' },
  dificil: { icon: 'bg-orange-500/15 text-orange-400', border: 'border-orange-500/25' },
  ultra:   { icon: 'bg-violet-500/15 text-violet-300', border: 'border-violet-500/25' },
}

export function AchievementCard({ achievement, unlocked, onShare, progress, customArt }: CardProps) {
  const isLocked = !unlocked
  const [showProof, setShowProof] = useState(false)
  const style = difficultyStyles[achievement.difficulty] ?? difficultyStyles.normal
  const achievementIcon = getIcon(achievement.icon)
  const showProgress = isLocked && progress && progress.current > 0 && progress.current < progress.target
  const progressPct = showProgress ? Math.min(100, Math.round((progress.current / progress.target) * 100)) : 0

  // Card visual menos morto quando há progresso real (vale ressaltar pacientes próximos de desbloquear)
  const lockedClass = isLocked
    ? showProgress
      ? 'border-border-subtle opacity-90'
      : 'border-border-subtle opacity-50 grayscale'
    : style.border

  return (
    <>
      <div
        className={cn(
          'bg-app-bg2 border rounded-cardLg p-5 relative transition-all',
          lockedClass
        )}
      >
        <div className="flex items-start gap-3">
          <div className={cn('p-2.5 rounded-xl flex-shrink-0', isLocked ? 'bg-app-bg3 text-text-muted' : style.icon)}>
            {isLocked ? (
              <Lock size={22} />
            ) : customArt ? (
              <img src={customArt} alt="" className="w-[22px] h-[22px] object-contain" />
            ) : (
              createElement(achievementIcon, { size: 22 })
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-syne text-sm font-bold text-text-primary truncate">
                {achievement.title}
              </p>
              <DifficultyBadge difficulty={achievement.difficulty} />
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              {achievement.description}
            </p>
            {showProgress && (
              <div className="mt-2 mb-1">
                <div className="flex items-center justify-between text-[10px] text-text-muted mb-0.5">
                  <span className="font-mono">{progress.current}/{progress.target}</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-1 bg-app-bg3 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-primary/60 rounded-full transition-all duration-700"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] text-text-muted">
                +{achievement.xp_reward} XP
              </span>
            </div>
            {unlocked && (
              <p className="text-[10px] text-text-muted mt-1">
                {new Date(unlocked.unlocked_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
            )}
            {achievement.requires_proof && !unlocked && (
              <button
                onClick={() => setShowProof(true)}
                className="mt-2 text-xs font-bold text-brand-accent hover:underline"
              >
                Enviar prova
              </button>
            )}
          </div>
          {unlocked && onShare && (
            <button
              onClick={() => onShare(achievement)}
              className="flex-shrink-0 p-2 rounded-lg hover:bg-app-bg3 text-text-muted hover:text-text-primary transition-colors"
            >
              <Share2 size={16} />
            </button>
          )}
        </div>
      </div>

      {showProof && (
        <AchievementProofModal
          achievement={achievement}
          onClose={() => setShowProof(false)}
          onSubmitted={() => window.location.reload()}
        />
      )}
    </>
  )
}
