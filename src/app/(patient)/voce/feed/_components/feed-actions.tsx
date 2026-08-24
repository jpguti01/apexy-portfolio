'use client'

import { useState, useTransition, useCallback, useEffect } from 'react'
import { Heart, MessageCircle, X, Send, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  toggleLikeAction,
  addCommentAction,
  deleteCommentAction,
  fetchCommentsAction,
} from '../actions'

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
  initialLiked: boolean
  initialLikeCount: number
  initialCommentCount: number
}

interface Comment {
  id: string
  content: string
  created_at: string
  author_user_id: string
  author_name: string
  author_avatar_url: string | null
  is_mine: boolean
}

export function FeedActions({
  workoutCompletionId,
  initialLiked,
  initialLikeCount,
  initialCommentCount,
}: Props) {
  const router = useRouter()
  const [liked, setLiked] = useState(initialLiked)
  const [likeCount, setLikeCount] = useState(initialLikeCount)
  const [commentCount, setCommentCount] = useState(initialCommentCount)
  const [, startLikeTransition] = useTransition()
  const [showSheet, setShowSheet] = useState(false)

  const handleLike = useCallback(() => {
    const wasLiked = liked
    setLiked(!wasLiked)
    setLikeCount(c => c + (wasLiked ? -1 : 1))

    startLikeTransition(async () => {
      const res = await toggleLikeAction(workoutCompletionId, wasLiked)
      if (!res.ok) {
        // rollback
        setLiked(wasLiked)
        setLikeCount(c => c + (wasLiked ? 1 : -1))
      } else {
        router.refresh()
      }
    })
  }, [liked, workoutCompletionId, router])

  return (
    <>
      <div className="flex items-center gap-1 mt-3 pl-1">
        <button
          type="button"
          onClick={handleLike}
          className={
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all ' +
            (liked
              ? 'text-pink-400 bg-pink-500/10 hover:bg-pink-500/15'
              : 'text-text-muted hover:text-pink-400 hover:bg-[var(--material-control)]')
          }
          aria-label={liked ? 'Descurtir' : 'Curtir'}
        >
          <Heart size={14} className={liked ? 'fill-pink-400' : ''} />
          {likeCount > 0 && <span className="numeric">{likeCount}</span>}
        </button>

        <button
          type="button"
          onClick={() => setShowSheet(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium text-text-muted hover:text-text-primary hover:bg-[var(--material-control)] transition-colors"
          aria-label="Comentários"
        >
          <MessageCircle size={14} />
          {commentCount > 0 && <span className="numeric">{commentCount}</span>}
        </button>
      </div>

      {showSheet && (
        <CommentSheet
          workoutCompletionId={workoutCompletionId}
          onClose={() => {
            setShowSheet(false)
            router.refresh()
          }}
          onCountChange={setCommentCount}
        />
      )}
    </>
  )
}

function CommentSheet({
  workoutCompletionId,
  onClose,
  onCountChange,
}: {
  workoutCompletionId: string
  onClose: () => void
  onCountChange: (n: number) => void
}) {
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetchCommentsAction(workoutCompletionId)
    setComments(res.comments)
    onCountChange(res.comments.length)
    setLoading(false)
  }, [workoutCompletionId, onCountChange])

  useEffect(() => {
    void load()
  }, [load])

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
        await load()
      }
    },
    [text, submitting, workoutCompletionId, load]
  )

  const handleDelete = useCallback(
    async (commentId: string) => {
      const prev = comments
      setComments(c => (c ? c.filter(x => x.id !== commentId) : c))
      const res = await deleteCommentAction(commentId)
      if (!res.ok && prev) {
        setComments(prev)
      } else {
        await load()
      }
    },
    [comments, load]
  )

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-app-bg2 border-t sm:border border-[var(--color-border)] sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col"
        style={{ maxHeight: '80vh' }}
        onClick={e => e.stopPropagation()}
      >
        <header className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <h2 className="font-syne text-base font-bold text-text-primary">Comentários</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 -mr-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3">
          {loading && (
            <p className="text-center text-xs text-text-muted py-6">Carregando...</p>
          )}
          {!loading && comments && comments.length === 0 && (
            <p className="text-center text-xs text-text-muted py-8">
              Nenhum comentário ainda. Seja o primeiro.
            </p>
          )}
          {!loading &&
            comments?.map(c => (
              <article key={c.id} className="flex items-start gap-2.5">
                <Link href={`/voce/${c.author_user_id}`} className="flex-shrink-0">
                  {c.author_avatar_url ? (

                    <img
                      src={c.author_avatar_url}
                      alt={c.author_name}
                      className="w-8 h-8 rounded-full object-cover border border-[var(--color-border)]"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center">
                      <span className="font-syne font-extrabold text-brand-primary text-[10px]">
                        {getInitials(c.author_name)}
                      </span>
                    </div>
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <Link
                      href={`/voce/${c.author_user_id}`}
                      className="text-[12px] font-semibold text-text-primary hover:underline"
                    >
                      {c.author_name}
                    </Link>
                    <span className="text-[10px] text-text-muted">{relativeTime(c.created_at)}</span>
                  </div>
                  <p className="text-[13px] text-text-primary/90 mt-0.5 break-words">{c.content}</p>
                </div>
                {c.is_mine && (
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="flex-shrink-0 p-1.5 -mr-1 rounded-md hover:bg-[var(--material-active)] text-text-muted hover:text-red-400 transition-colors"
                    aria-label="Excluir comentário"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </article>
            ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-[var(--color-border)] p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Escreva um comentário..."
            maxLength={500}
            className="flex-1 bg-[var(--material-card)] border border-[var(--color-border)] rounded-full px-4 py-2.5 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-primary-soft-40 transition-colors"
          />
          <button
            type="submit"
            disabled={text.trim().length === 0 || submitting}
            className="flex-shrink-0 w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-on-primary disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-transform"
            aria-label="Enviar"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  )
}
