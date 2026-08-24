'use client'

import { useState, useTransition, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Heart } from 'lucide-react'
import { motion, useAnimationControls } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { toggleLikeAction } from '../../../feed/actions'

interface Props {
  workoutCompletionId: string
  initialLiked: boolean
  initialLikeCount: number
}

interface LikeRow {
  workout_completion_id: string
  profile_id: string
}

export function WorkoutLikeButton({ workoutCompletionId, initialLiked, initialLikeCount }: Props) {
  const router = useRouter()
  const [liked, setLiked] = useState(initialLiked)
  const [count, setCount] = useState(initialLikeCount)
  const heartControls = useAnimationControls()
  const [, start] = useTransition()

  useEffect(() => {
    setLiked(initialLiked)
    setCount(initialLikeCount)
  }, [initialLiked, initialLikeCount])

  const pulseHeart = useCallback(() => {
    void heartControls.start({
      scale: [1, 1.4, 1],
      transition: { duration: 0.4, ease: 'easeOut' },
    })
  }, [heartControls])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`workout_likes:${workoutCompletionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'workout_likes',
          filter: `workout_completion_id=eq.${workoutCompletionId}`,
        },
        payload => {
          const row = payload.new as LikeRow
          setCount(c => c + 1)
          pulseHeart()
          void supabase.auth.getUser().then(({ data: { user } }) => {
            if (!user) return
            void supabase
              .from('profiles')
              .select('id')
              .eq('user_id', user.id)
              .maybeSingle()
              .then(({ data: prof }) => {
                if (prof?.id !== row.profile_id) router.refresh()
              })
          })
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'workout_likes',
          filter: `workout_completion_id=eq.${workoutCompletionId}`,
        },
        () => {
          setCount(c => Math.max(0, c - 1))
          router.refresh()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [workoutCompletionId, router, pulseHeart])

  const handle = useCallback(() => {
    const wasLiked = liked
    setLiked(!wasLiked)
    setCount(c => c + (wasLiked ? -1 : 1))

    start(async () => {
      const res = await toggleLikeAction(workoutCompletionId, wasLiked)
      if (!res.ok) {
        setLiked(wasLiked)
        setCount(c => c + (wasLiked ? 1 : -1))
      } else {
        router.refresh()
      }
    })
  }, [liked, workoutCompletionId, router])

  return (
    <button
      type="button"
      onClick={handle}
      className={
        'inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium transition-all ' +
        (liked
          ? 'text-pink-400 bg-pink-500/10 hover:bg-pink-500/15'
          : 'text-text-muted hover:text-pink-400 hover:bg-[var(--material-control)]')
      }
      aria-label={liked ? 'Descurtir' : 'Curtir'}
    >
      <motion.span animate={heartControls} className="inline-flex">
        <Heart size={16} className={liked ? 'fill-pink-400' : ''} />
      </motion.span>
      <span className="numeric">
        {count} {count === 1 ? 'curtida' : 'curtidas'}
      </span>
    </button>
  )
}
