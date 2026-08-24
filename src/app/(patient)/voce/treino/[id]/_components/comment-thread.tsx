'use client'

import { useState, useCallback, useTransition, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Send, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { addCommentAction, deleteCommentAction } from '../../../feed/actions'

export interface ThreadComment {
  id: string
  content: string
  created_at: string
  author_user_id: string
  author_name: string
  author_avatar_url: string | null
  is_mine: boolean
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diffMs / 60_000)
  if (min < 1) return 'agora'
  if (min < 60) return `${min}min`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d`
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

interface Props {
  workoutCompletionId: string
  initialComments: ThreadComment[]
}

interface RawComment {
  id: string
  content: string
  created_at: string
  workout_completion_id: string
  profile_id: string
}

export function CommentThread({ workoutCompletionId, initialComments }: Props) {
  const router = useRouter()
  const [comments, setComments] = useState<ThreadComment[]>(initialComments)
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [, startDelete] = useTransition()

  useEffect(() => {
    setComments(initialComments)
  }, [initialComments])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`workout_comments:${workoutCompletionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'workout_comments',
          filter: `workout_completion_id=eq.${workoutCompletionId}`,
        },
        async payload => {
          const row = payload.new as RawComment
          setComments(prev => {
            if (prev.some(c => c.id === row.id)) return prev
            return [
              ...prev,
              {
                id: row.id,
                content: row.content,
                created_at: row.created_at,
                author_user_id: '',
                author_name: 'Carregando…',
                author_avatar_url: null,
                is_mine: false,
              },
            ]
          })
          router.refresh()
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'workout_comments',
          filter: `workout_completion_id=eq.${workoutCompletionId}`,
        },
        payload => {
          const row = payload.old as { id: string }
          setComments(prev => prev.filter(c => c.id !== row.id))
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [workoutCompletionId, router])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const trimmed = text.trim()
      if (trimmed.length === 0 || submitting) return
      setSubmitting(true)
      const res = await addCommentAction(workoutCompletionId, trimmed)
      setSubmitting(false)
      if (res.ok) {
        setText('')
        router.refresh()
      }
    },
    [text, submitting, workoutCompletionId, router]
  )

  const handleDelete = useCallback(
    (commentId: string) => {
      const prev = comments
      setComments(c => c.filter(x => x.id !== commentId))
      startDelete(async () => {
        const res = await deleteCommentAction(commentId)
        if (!res.ok) {
          setComments(prev)
        } else {
          router.refresh()
        }
      })
    },
    [comments, router]
  )

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-2"
      >
        <input
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Escreva um comentário..."
          maxLength={500}
          className="flex-1 bg-transparent px-3 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={text.trim().length === 0 || submitting}
          className="flex-shrink-0 w-9 h-9 rounded-full bg-brand-primary flex items-center justify-center text-on-primary disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-transform"
          aria-label="Enviar"
        >
          <Send size={14} />
        </button>
      </form>

      {comments.length === 0 ? (
        <p className="text-center text-xs text-text-muted py-6">
          Nenhum comentário ainda. Seja o primeiro.
        </p>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
          {comments.map(c => (
            <motion.li
              key={c.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex items-start gap-2.5"
            >
              <Link href={`/voce/${c.author_user_id}`} className="flex-shrink-0">
                {c.author_avatar_url ? (

                  <img
                    src={c.author_avatar_url}
                    alt={c.author_name}
                    className="w-9 h-9 rounded-full object-cover border border-[var(--color-border)]"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center">
                    <span className="font-syne font-extrabold text-brand-primary text-[10px]">
                      {getInitials(c.author_name)}
                    </span>
                  </div>
                )}
              </Link>
              <div className="flex-1 min-w-0 bg-[var(--material-card)] border border-[var(--color-hairline)] rounded-2xl px-3.5 py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <Link
                    href={`/voce/${c.author_user_id}`}
                    className="text-[12px] font-semibold text-text-primary hover:underline truncate"
                  >
                    {c.author_name}
                  </Link>
                  <span className="text-[10px] text-text-muted flex-shrink-0">
                    {relativeTime(c.created_at)}
                  </span>
                </div>
                <p className="text-[13px] text-text-primary/90 mt-1 break-words whitespace-pre-line">
                  {c.content}
                </p>
              </div>
              {c.is_mine && (
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="flex-shrink-0 p-1.5 rounded-md hover:bg-[var(--material-active)] text-text-muted hover:text-red-400 transition-colors"
                  aria-label="Excluir comentário"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </motion.li>
          ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
