'use client'

import { useOptimistic, useTransition, useState } from 'react'
import { Check, Circle, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAchievements } from '@/components/patient/achievement-provider'
import { toggleMealCompletion, toggleWorkoutCompletion } from '@/lib/completions/actions'

type Kind = 'meal' | 'workout'
type Size = 'sm' | 'md'

interface Props {
  itemId: string
  kind: Kind
  initialCompleted: boolean
  patientId: string
  size?: Size
  label?: { pending?: string; completed?: string }
  workoutTitle?: string
  onChange?: (completed: boolean) => void
}

export function CompletionToggle({
  itemId,
  kind,
  initialCompleted,
  patientId,
  size = 'md',
  label,
  workoutTitle,
  onChange,
}: Props) {
  const [completed, setCompleted] = useState(initialCompleted)
  const [optimistic, setOptimistic] = useOptimistic(completed, (_s, next: boolean) => next)
  const [pending, start] = useTransition()
  const { celebrate } = useAchievements()

  const pendingText = label?.pending ?? (kind === 'meal' ? 'Marcar como feita' : 'Concluir treino')
  const completedText = label?.completed ?? (kind === 'meal' ? 'Refeição concluída' : 'Treino concluído')

  const isSm = size === 'sm'

  function handleClick() {
    if (pending) return
    const next = !optimistic
    start(async () => {
      setOptimistic(next)
      const result = kind === 'meal'
        ? await toggleMealCompletion(itemId)
        : await toggleWorkoutCompletion(itemId, { title: workoutTitle })

      if (!result.ok) {
        setOptimistic(!next)
        return
      }
      setCompleted(result.completed)
      onChange?.(result.completed)

      if (result.completed && result.achievements.length > 0) {
        celebrate(result.achievements, patientId)
      }
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={optimistic}
      className={`group inline-flex items-center gap-2 rounded-full border transition-all select-none
        ${isSm ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'}
        ${optimistic
          ? 'bg-brand-primary/15 border-brand-primary/40 text-brand-primary'
          : 'bg-app-bg3 border-border-subtle text-text-muted hover:text-text-primary hover:border-border-strong'}
        disabled:opacity-60 font-syne font-semibold tracking-wide`}
    >
      <span className={`relative flex items-center justify-center ${isSm ? 'w-4 h-4' : 'w-5 h-5'}`}>
        {pending ? (
          <Loader2 size={isSm ? 12 : 14} className="animate-spin" />
        ) : optimistic ? (
          <motion.span
            key="done"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            className="flex"
          >
            <Check size={isSm ? 12 : 14} strokeWidth={3} />
          </motion.span>
        ) : (
          <Circle size={isSm ? 12 : 14} className="opacity-60 group-hover:opacity-100" />
        )}
      </span>
      <span>{optimistic ? completedText : pendingText}</span>
    </button>
  )
}
