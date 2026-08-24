'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { WeekStatsGrid } from './week-stats-grid'
import { StreakCalendar } from './streak-calendar'
import { ActivityChart } from './activity-chart'
import { UpgradeBanner } from './upgrade-banner'
import { TrophyRow } from './trophy-row'
import { TreinosTab } from './treinos-tab'
import { AtividadesTab } from './atividades-tab'
import type { Tier, WeekBar } from '../_lib/stats'

type TabId = 'progresso' | 'treinos' | 'atividades'

interface Workout {
  id: string
  title: string
  duration_min: number | null
  date: string
  completed_at: string
}

interface Checkin {
  id: string
  date: string
  weight_kg: number | null
  sleep_hours: number | null
  trained: boolean | null
  mood: number | null
  water_ml: number | null
}

interface TrophyDef {
  id: string
  threshold: number
  label: string
  color: string
  display_order: number
}

interface Props {
  weekStats: { minutes: number; workouts: number; meals: number; calories: number; checkins: number; waterMl: number }
  streak: { current: number; best: number }
  monthActiveDates: string[]
  weeklyStreakWeeks: number
  activitiesInStreak: number
  chartData: WeekBar[]
  recentWorkouts: Workout[]
  recentCheckins: Checkin[]
  tier: Tier
  newWorkoutsBadge: boolean
  trophyCatalog: TrophyDef[]
  unlockedTrophyIds: string[]
}

export function VoceTabs({
  weekStats,
  monthActiveDates,
  weeklyStreakWeeks,
  activitiesInStreak,
  chartData,
  recentWorkouts,
  recentCheckins,
  tier,
  newWorkoutsBadge,
  trophyCatalog,
  unlockedTrophyIds,
}: Props) {
  const unlockedSet = new Set(unlockedTrophyIds)
  const [active, setActive] = useState<TabId>('progresso')

  const tabs: Array<{ id: TabId; label: string; badge?: boolean }> = [
    { id: 'progresso', label: 'Resumo' },
    { id: 'treinos', label: 'Treinos', badge: newWorkoutsBadge },
    { id: 'atividades', label: 'Atividades' },
  ]

  return (
    <div className="max-w-2xl lg:max-w-6xl mx-auto px-5">
      {/* Tab strip */}
      <div className="border-b border-[var(--color-border)] mb-5 flex items-center">
        {tabs.map(t => {
          const isActive = t.id === active
          return (
            <button
              key={t.id}
              onClick={() => setActive(t.id)}
              className={cn(
                'relative flex items-center gap-1.5 px-4 py-3 text-sm font-syne font-bold transition-colors',
                isActive ? 'text-text-primary' : 'text-text-muted hover:text-text-primary/70'
              )}
            >
              {t.label}
              {t.badge && (
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              )}
              {isActive && (
                <motion.div
                  layoutId="voce-tab-underline"
                  className="absolute left-3 right-3 -bottom-px h-0.5 rounded-full"
                  style={{ background: 'linear-gradient(90deg,var(--color-primary),var(--brand-teal))' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
            </button>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
        >
          {active === 'progresso' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
              {/* Coluna principal: stats + charts (mobile: full; desktop: 2/3) */}
              <div className="space-y-4 lg:col-span-2">
                <div>
                  <p className="font-syne text-xs tracking-widest uppercase text-text-muted mb-2">
                    Esta semana
                  </p>
                  <WeekStatsGrid
                    minutes={weekStats.minutes}
                    workouts={weekStats.workouts}
                    calories={weekStats.calories}
                    meals={weekStats.meals}
                    checkins={weekStats.checkins}
                    waterMl={weekStats.waterMl}
                  />
                </div>

                <ActivityChart data={chartData} />

                <StreakCalendar
                  activeDates={monthActiveDates}
                  weeksStreak={weeklyStreakWeeks}
                  activitiesInStreak={activitiesInStreak}
                />
              </div>

              {/* Coluna lateral: upgrade + troféus (mobile: full debaixo; desktop: 1/3 ao lado) */}
              <div className="space-y-4 lg:col-span-1">
                <UpgradeBanner tier={tier} />
                <TrophyRow catalog={trophyCatalog} unlockedIds={unlockedSet} />
              </div>
            </div>
          )}

          {active === 'treinos' && <TreinosTab workouts={recentWorkouts} />}

          {active === 'atividades' && <AtividadesTab checkins={recentCheckins} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
