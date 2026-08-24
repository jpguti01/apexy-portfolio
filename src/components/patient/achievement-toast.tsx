'use client'

import { createElement, useEffect } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { Achievement } from '@/types/achievements'
import * as LucideIcons from 'lucide-react'

function getIcon(name: string) {
  const formatted = name
    .split('-')
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join('') as keyof typeof LucideIcons
  const Icon = LucideIcons[formatted] as unknown
  if (typeof Icon === 'function') return Icon as React.ComponentType<{ size?: number; className?: string }>
  return LucideIcons.Trophy
}

const RARITY_STYLES: Record<string, {
  border: string
  bg: string
  text: string
  iconBg: string
  glowColor: string
}> = {
  facil: {
    border: 'border-brand-primary-soft-30',
    bg: 'bg-brand-primary-soft-10',
    text: 'text-brand-primary',
    iconBg: 'bg-brand-primary-soft-15',
    glowColor: 'rgba(212, 245, 106, 0.5)',
  },
  medio: {
    border: 'border-brand-primary/40',
    bg: 'bg-brand-primary-soft-10',
    text: 'text-brand-primary',
    iconBg: 'bg-brand-primary-soft-20',
    glowColor: 'rgba(212, 245, 106, 0.5)',
  },
  dificil: {
    border: 'border-purple-400/40',
    bg: 'bg-purple-400/8',
    text: 'text-purple-400',
    iconBg: 'bg-purple-400/20',
    glowColor: 'rgba(192, 132, 252, 0.55)',
  },
  ultra: {
    border: 'border-amber-400/50',
    bg: 'bg-amber-400/10',
    text: 'text-amber-400',
    iconBg: 'bg-amber-400/20',
    glowColor: 'rgba(251, 191, 36, 0.6)',
  },
}

function Sparkle({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      className={cn('absolute pointer-events-none', className)}
      style={{ animation: `sparkle-spin 1500ms ease-out ${delay}ms forwards` }}
    >
      <path
        d="M6 0 L7 5 L12 6 L7 7 L6 12 L5 7 L0 6 L5 5 Z"
        fill="currentColor"
      />
    </svg>
  )
}

interface AchievementToastProps {
  achievement: Achievement
  onDismiss: () => void
}

export function AchievementToast({ achievement, onDismiss }: AchievementToastProps) {
  const isHighlight = achievement.difficulty === 'dificil' || achievement.difficulty === 'ultra'
  const duration = isHighlight ? 5000 : 3000
  const achievementIcon = getIcon(achievement.icon)
  const rarity = RARITY_STYLES[achievement.difficulty] ?? RARITY_STYLES.medio

  useEffect(() => {
    const timer = setTimeout(onDismiss, duration)
    return () => clearTimeout(timer)
  }, [duration, onDismiss])

  useEffect(() => {
    const soundEnabled = localStorage.getItem('apex_sound_enabled') !== 'false'
    const vibrationEnabled = localStorage.getItem('apex_vibration_enabled') !== 'false'

    if (isHighlight && soundEnabled) {
      const audio = new Audio('/sounds/achievement.mp3')
      audio.volume = 0.5
      audio.play().catch(() => {})
    }

    if (vibrationEnabled && navigator.vibrate) {
      navigator.vibrate(isHighlight ? [50, 30, 100] : 50)
    }
  }, [isHighlight])

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className={cn(
        'pointer-events-auto flex items-center gap-3 rounded-cardLg border p-4 shadow-2xl backdrop-blur-md cursor-pointer relative unlock-glow',
        rarity.border,
        rarity.bg,
        isHighlight ? 'min-w-[320px]' : 'min-w-[280px]'
      )}
      style={{ '--unlock-glow-color': rarity.glowColor } as React.CSSProperties}
      onClick={onDismiss}
    >
      <Sparkle className={cn('top-1 left-2', rarity.text)} delay={0} />
      <Sparkle className={cn('top-2 right-3', rarity.text)} delay={300} />
      <Sparkle className={cn('bottom-2 left-1/2', rarity.text)} delay={600} />

      <div
        className={cn(
          'flex-shrink-0 p-2.5 rounded-xl',
          rarity.iconBg,
          rarity.text
        )}
      >
        {createElement(achievementIcon, { size: 22 })}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn('font-syne text-sm font-bold truncate', rarity.text)}>
          {achievement.title}
        </p>
        <p className="text-xs text-text-muted truncate">{achievement.description}</p>
      </div>
      <span className={cn('font-syne text-xs font-bold flex-shrink-0', rarity.text)}>
        +{achievement.xp_reward} XP
      </span>

      {isHighlight && (
        <motion.div
          className={cn('absolute inset-0 rounded-cardLg border pointer-events-none', rarity.border)}
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
    </motion.div>
  )
}
