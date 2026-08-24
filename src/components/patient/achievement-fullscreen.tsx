'use client'

import { createElement, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import type { Achievement } from '@/types/achievements'
import { ConfettiCanvas } from './confetti-canvas'
import { Share2, X } from 'lucide-react'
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

interface FullscreenProps {
  achievement: Achievement
  onDismiss: () => void
  onShare: (achievement: Achievement) => void
}

export function AchievementFullscreen({ achievement, onDismiss, onShare }: FullscreenProps) {
  const achievementIcon = getIcon(achievement.icon)

  useEffect(() => {
    const soundEnabled = localStorage.getItem('apex_sound_enabled') !== 'false'
    const vibrationEnabled = localStorage.getItem('apex_vibration_enabled') !== 'false'

    if (soundEnabled) {
      const audio = new Audio('/sounds/achievement.mp3')
      audio.volume = 0.7
      audio.play().catch(() => {})
    }

    if (vibrationEnabled && navigator.vibrate) {
      navigator.vibrate([100, 50, 100, 50, 200])
    }

    const timer = setTimeout(onDismiss, 8000)
    return () => clearTimeout(timer)
  }, [onDismiss])

  const handleShare = useCallback(() => {
    onShare(achievement)
    onDismiss()
  }, [achievement, onShare, onDismiss])

  return (
    <>
      <ConfettiCanvas />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-6"
        onClick={onDismiss}
      >
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', damping: 15, stiffness: 300 }}
          className="bg-app-bg2 border border-brand-orange/30 rounded-cardLg p-8 max-w-sm w-full text-center relative"
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={onDismiss}
            aria-label="Dispensar"
            className="absolute top-4 right-4 size-11 grid place-items-center text-text-muted hover:text-text-primary transition-colors"
          >
            <X size={20} />
          </button>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', damping: 10, stiffness: 200 }}
            className="w-20 h-20 mx-auto mb-5 rounded-full bg-brand-orange/15 border-2 border-brand-orange/40 flex items-center justify-center"
          >
            {createElement(achievementIcon, { size: 36, className: 'text-brand-orange' })}
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <p className="font-syne text-[10px] font-bold tracking-[0.16em] uppercase text-brand-orange/70 mb-2">
              Conquista Desbloqueada
            </p>
            <h2 className="font-syne text-2xl font-extrabold text-text-primary mb-2">
              {achievement.title}
            </h2>
            <p className="text-sm text-text-muted mb-4">
              {achievement.description}
            </p>
            <span className="inline-block font-syne text-lg font-bold text-brand-orange">
              +{achievement.xp_reward} XP
            </span>
          </motion.div>

          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-6 flex gap-3"
          >
            <button
              onClick={handleShare}
              className="flex-1 flex items-center justify-center gap-2 bg-brand-orange text-app-bg font-syne text-xs font-bold py-3 rounded-card hover:opacity-90 transition-opacity"
            >
              <Share2 size={16} /> Compartilhar
            </button>
            <button
              onClick={onDismiss}
              className="px-5 bg-app-bg3 border border-border-strong text-text-muted font-syne text-xs font-bold py-3 rounded-card hover:text-text-primary transition-colors"
            >
              Fechar
            </button>
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  )
}
