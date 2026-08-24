'use client'

import { Play } from 'lucide-react'

export function StartWorkoutButton() {
  return (
    <button
      onClick={() => {
        const target = document.querySelector('[data-workout-plan]') as HTMLElement | null
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }}
      className="apex-card p-4 flex items-center justify-center gap-2 bg-brand-primary text-on-primary font-syne font-bold text-sm hover:opacity-90 transition w-full"
    >
      <Play size={14} fill="currentColor" />
      Iniciar treino
    </button>
  )
}
