'use client'

import { useEffect, useState } from 'react'
import type { CelebrationDetectionResult } from '@/lib/cockpit/celebration-triggers'

interface Props {
  triggers: CelebrationDetectionResult
}

export function CelebrationOverlay({ triggers }: Props) {
  const [activeAnimation, setActiveAnimation] = useState<'wave' | 'bloom' | null>(null)
  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    const reducedMotion = (() => {
      if (typeof document === 'undefined') return false
      const explicit = document.documentElement.getAttribute('data-reduce-motion')
      if (explicit === 'true') return true
      if (explicit === 'false') return false
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    })()

    function fireOnce(kind: 'wave' | 'bloom', storageKey: string): (() => void) | undefined {
      try {
        if (localStorage.getItem(storageKey) === '1') return undefined
      } catch {}
      setActiveAnimation(kind)
      try { localStorage.setItem(storageKey, '1') } catch {}
      const duration = reducedMotion ? 400 : (kind === 'wave' ? 1200 : 1800)
      const t = setTimeout(() => setActiveAnimation(null), duration)
      return () => clearTimeout(t)
    }

    if (triggers.streakRecord) {
      return fireOnce('wave', `celebration:wave:${today}`)
    }
    if (triggers.firstCheckinOfWeek) {
      return fireOnce('bloom', `celebration:bloom:${today}`)
    }
  }, [triggers.streakRecord, triggers.firstCheckinOfWeek, today])

  if (!activeAnimation) return null

  if (activeAnimation === 'wave') {
    return (
      <div
        className="cockpit-celebration-wave fixed inset-0 pointer-events-none z-[5]"
        aria-hidden="true"
      />
    )
  }

  return (
    <div
      className="cockpit-celebration-bloom fixed inset-0 pointer-events-none z-[5]"
      aria-hidden="true"
    />
  )
}
