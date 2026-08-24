'use client'

import { useMemo } from 'react'
import { HydrationTracker as MenuHydrationTracker } from '@/components/patient/menu/hydration-tracker'
import { appDay } from '@/lib/date/app-day'

interface Props {
  patientId: string
  initialWaterMl: number
  dailyGoalMl?: number
}

export function HydrationTracker({ patientId, initialWaterMl, dailyGoalMl = 3000 }: Props) {
  const today = useMemo(() => appDay(), [])

  return (
    <MenuHydrationTracker
      patientId={patientId}
      date={today}
      initialMl={initialWaterMl}
      goalMl={dailyGoalMl}
    />
  )
}
