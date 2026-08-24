'use client'

import { useState, useCallback } from 'react'
import { Copy, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Achievement, UnlockedAchievement, AchievementCategory, AchievementDifficulty } from '@/types/achievements'
import { AchievementCard } from '@/components/patient/achievement-card'
import { ShareCardGenerator } from '@/components/patient/share-card-generator'
import { shareAchievement } from '@/lib/achievements/actions'

const tabs: { label: string; value: AchievementCategory | 'all' }[] = [
  { label: 'Todas', value: 'all' },
  { label: 'Diário', value: 'daily' },
  { label: 'Corpo', value: 'body' },
  { label: 'Nutrição', value: 'nutrition' },
  { label: 'Consistência', value: 'consistency' },
  { label: 'Jornada', value: 'journey' },
  { label: 'Marcos', value: 'milestone' },
  { label: 'Social', value: 'social' },
  { label: 'Catálogo', value: 'discovery' },
  { label: 'Comunidade', value: 'community' },
  { label: 'Apex', value: 'coach' },
  { label: 'Wearables', value: 'wearables' },
  { label: 'Exames', value: 'health_data' },
  { label: 'Plataforma', value: 'platform' },
]

const difficultyTabs: { label: string; value: AchievementDifficulty | 'all' }[] = [
  { label: 'Todas', value: 'all' },
  { label: 'Fácil', value: 'facil' },
  { label: 'Normal', value: 'normal' },
  { label: 'Médio', value: 'medio' },
  { label: 'Difícil', value: 'dificil' },
  { label: 'Ultra', value: 'ultra' },
]

interface Props {
  achievements: Achievement[]
  unlocked: UnlockedAchievement[]
  xp: number
  level: number
  referralCode: string
  referralCount: number
  patientId: string | null
  progressMap?: Record<string, { current: number; target: number }>
}

export function AchievementsShowcase({ achievements, unlocked, xp: _xp, level, referralCode, referralCount, patientId, progressMap = {} }: Props) {
  const [tab, setTab] = useState<AchievementCategory | 'all'>('all')
  const [difficulty, setDifficulty] = useState<AchievementDifficulty | 'all'>('all')
  const [sharing, setSharing] = useState<Achievement | null>(null)
  const [copied, setCopied] = useState(false)

  const unlockedIds = new Set(unlocked.map(u => u.id))
  const unlockedMap = new Map(unlocked.map(u => [u.id, u]))

  // Hidden filter: conquistas hidden bloqueadas não aparecem no catálogo
  const visible = achievements.filter(a => {
    if (a.is_hidden && !unlockedIds.has(a.id)) return false
    return true
  })

  const filtered = visible.filter(a => {
    if (tab !== 'all' && a.category !== tab) return false
    if (difficulty !== 'all' && a.difficulty !== difficulty) return false
    return true
  })

  // Sort: locked com progress > 0 primeiro, depois locked sem progress,
  // depois recém-desbloqueadas, depois desbloqueadas antigas
  const sorted = [...filtered].sort((a, b) => {
    const aUnlocked = unlockedIds.has(a.id)
    const bUnlocked = unlockedIds.has(b.id)
    if (!aUnlocked && bUnlocked) return -1
    if (aUnlocked && !bUnlocked) return 1
    if (!aUnlocked && !bUnlocked) {
      const aProgress = progressMap[a.id]
      const bProgress = progressMap[b.id]
      const aPct = aProgress ? aProgress.current / aProgress.target : -1
      const bPct = bProgress ? bProgress.current / bProgress.target : -1
      if (aPct !== bPct) return bPct - aPct  // mais perto de desbloquear primeiro
      return a.sort_order - b.sort_order
    }
    // Both unlocked: mais recente primeiro
    const aDate = unlockedMap.get(a.id)?.unlocked_at ?? ''
    const bDate = unlockedMap.get(b.id)?.unlocked_at ?? ''
    return bDate.localeCompare(aDate)
  })

  const hiddenLockedCount = achievements.filter(a => a.is_hidden && !unlockedIds.has(a.id)).length

  const handleShare = useCallback(async (achievement: Achievement) => {
    if (!patientId) return
    setSharing(achievement)
    await shareAchievement(patientId, achievement.id)
  }, [patientId])

  const handleCopyCode = useCallback(() => {
    navigator.clipboard.writeText(referralCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [referralCode])

  const handleWhatsAppInvite = useCallback(() => {
    const text = encodeURIComponent(
      `Junte-se ao Apex! Use meu codigo ${referralCode} para comecar sua jornada de saude e treino.`
    )
    window.open(`https://wa.me/?text=${text}`, '_blank')
  }, [referralCode])

  return (
    <>
      {/* Referral section */}
      <div className="bg-app-bg2 border border-border-strong rounded-cardLg p-5 mb-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted mb-3">
          Convide amigos
        </p>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1 bg-app-bg3 border border-border-subtle rounded-card px-4 py-2.5 font-mono text-lg font-bold text-brand-primary text-center tracking-widest">
            {referralCode}
          </div>
          <button
            onClick={handleCopyCode}
            className="p-3 bg-app-bg3 border border-border-strong rounded-card hover:border-white/20 transition-colors"
          >
            {copied ? <Check size={18} className="text-brand-primary" /> : <Copy size={18} className="text-text-muted" />}
          </button>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-text-muted">
            {referralCount} amigo{referralCount !== 1 ? 's' : ''} convidado{referralCount !== 1 ? 's' : ''}
          </p>
          <button
            onClick={handleWhatsAppInvite}
            className="bg-brand-primary text-on-primary font-syne text-xs font-bold px-5 py-2 rounded-card hover:opacity-90 transition-opacity"
          >
            Convidar via WhatsApp
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {tabs.map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              'font-syne text-xs font-bold px-4 py-2 rounded-card whitespace-nowrap transition-all',
              tab === t.value
                ? 'bg-brand-primary text-on-primary'
                : 'bg-app-bg2 border border-border-strong text-text-muted hover:text-text-primary'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Difficulty filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {difficultyTabs.map(t => (
          <button
            key={t.value}
            onClick={() => setDifficulty(t.value)}
            className={cn(
              'font-syne text-[11px] font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-all border',
              difficulty === t.value
                ? 'bg-[var(--material-active)] border-[var(--color-border-mid)] text-text-primary'
                : 'bg-transparent border-border-subtle text-text-muted hover:text-text-primary'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sorted.map(a => (
          <AchievementCard
            key={a.id}
            achievement={a}
            unlocked={unlockedMap.get(a.id)}
            progress={progressMap[a.id]}
            onShare={handleShare}
          />
        ))}
      </div>

      {hiddenLockedCount > 0 && (
        <p className="text-xs text-text-muted text-center mt-6">
          {hiddenLockedCount} {hiddenLockedCount === 1 ? 'conquista secreta' : 'conquistas secretas'} a desbloquear
        </p>
      )}

      {sharing && (
        <ShareCardGenerator
          achievement={sharing}
          level={level}
          referralCode={referralCode}
          onClose={() => setSharing(null)}
        />
      )}
    </>
  )
}
