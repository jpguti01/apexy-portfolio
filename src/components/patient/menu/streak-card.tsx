'use client'

import { motion } from 'framer-motion'
import { Flame } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface Props {
  currentDays: number
  bestDays: number
}

export function StreakCard({ currentDays, bestDays }: Props) {
  const t = useTranslations('today')

  function contextMessage(current: number, best: number): string {
    if (current === 0) return t('streak.msg_zero')
    if (best > 0 && current >= best) return t('streak.msg_record')
    const diff = best - current
    if (diff === 1) return t('streak.msg_one_to_record')
    if (diff <= 3) return t('streak.msg_few_to_record', { diff })
    if (current === 1) return t('streak.msg_streak_singular')
    return t('streak.msg_streak_plural', { count: current })
  }

  const msg = contextMessage(currentDays, bestDays)
  const isRecord = currentDays > 0 && currentDays >= bestDays
  const ringMax = Math.max(bestDays, currentDays, 7)
  const ringPct = Math.min(1, currentDays / ringMax)
  const radius = 34
  const circumference = 2 * Math.PI * radius
  const dayUnit = (n: number) => (n === 1 ? t('streak.day_singular') : t('streak.day_plural'))

  return (
    <div className="apex-card relative overflow-hidden p-5">
      <div className="relative flex items-center gap-4">
        <div className="relative h-[82px] w-[82px] flex-shrink-0">
          <svg viewBox="0 0 82 82" className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id="streak-ring-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F5874A" />
                <stop offset="100%" stopColor="var(--color-primary)" />
              </linearGradient>
            </defs>
            <circle
              cx="41"
              cy="41"
              r={radius}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth="7"
            />
            <motion.circle
              cx="41"
              cy="41"
              r={radius}
              fill="none"
              stroke="url(#streak-ring-gradient)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={false}
              animate={{ strokeDashoffset: circumference * (1 - ringPct) }}
              transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
            />
          </svg>
          <motion.div
            animate={currentDays > 0 ? { scale: [1, 1.04, 1] } : {}}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <div className="apex-icon-tile flex h-12 w-12 items-center justify-center rounded-[16px]">
              <Flame size={24} className="text-brand-orange" />
            </div>
          </motion.div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-[10px] uppercase tracking-[0.14em] text-text-muted">
            {t('streak.current_label')}
          </p>
          <p className="numeric font-syne text-[34px] font-extrabold leading-none text-text-primary">
            {currentDays}{' '}
            <span className="text-base font-bold text-text-muted">
              {dayUnit(currentDays)}
            </span>
            {isRecord && currentDays > 0 && (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 16, delay: 0.2 }}
                className="ml-2 inline-flex items-center rounded-full border border-brand-primary/25 bg-brand-primary/10 px-2 py-0.5 align-middle font-syne text-[9px] uppercase tracking-[0.14em] text-brand-primary"
              >
                {t('streak.record_badge')}
              </motion.span>
            )}
          </p>
          <p className="mt-1 text-[11px] text-text-muted">
            {t('streak.record_label', { count: bestDays, unit: dayUnit(bestDays) })}
          </p>
        </div>
      </div>
      <p className="relative mt-4 border-t border-[var(--color-border)] pt-3 text-xs text-text-muted">
        {msg}
      </p>
    </div>
  )
}
