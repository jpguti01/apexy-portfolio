'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus, UserCheck, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Props {
  myProfileId: string
  targetProfileId: string
  initialFollowing: boolean
}

export function FollowButton({ myProfileId, targetProfileId, initialFollowing }: Props) {
  const router = useRouter()
  const [following, setFollowing] = useState(initialFollowing)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const handleClick = () => {
    setError(null)
    const next = !following
    setFollowing(next) // otimista

    startTransition(async () => {
      const supabase = createClient()
      const op = next
        ? supabase.from('follows').insert({
            follower_id: myProfileId,
            following_id: targetProfileId,
          })
        : supabase
            .from('follows')
            .delete()
            .eq('follower_id', myProfileId)
            .eq('following_id', targetProfileId)

      const { error: opError } = await op

      if (opError) {
        setFollowing(!next) // rollback
        setError('Tente novamente.')
        return
      }
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-syne font-bold transition-all active:scale-[0.97] disabled:opacity-60 ${
          following
            ? 'bg-[var(--material-active)] text-text-primary border border-[var(--color-border-mid)] hover:bg-[var(--material-control)]'
            : 'bg-brand-primary text-on-primary border border-transparent'
        }`}
      >
        {isPending ? (
          <Loader2 size={13} className="animate-spin" />
        ) : following ? (
          <UserCheck size={13} />
        ) : (
          <UserPlus size={13} />
        )}
        {following ? 'Seguindo' : 'Seguir'}
      </button>
      {error && <span className="text-[10px] text-danger">{error}</span>}
    </div>
  )
}
