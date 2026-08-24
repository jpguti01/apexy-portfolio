import type { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Dumbbell, Clock, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatDuration } from '../../_lib/stats'
import { WorkoutLikeButton } from './_components/workout-like-button'
import { CommentThread, type ThreadComment } from './_components/comment-thread'
import { LikesPreview } from './_components/likes-preview'
import { ShareButton } from './_components/share-button'

export const dynamic = 'force-dynamic'

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

function fullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diffMs / 60_000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min}min`
  const h = Math.floor(min / 60)
  if (h < 24) return `há ${h}h`
  const d = Math.floor(h / 24)
  if (d < 7) return `há ${d}d`
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data: workout } = await supabase
    .from('workout_completions')
    .select('title, duration_min, completed_at, photo_url, patient_id')
    .eq('id', id)
    .maybeSingle()

  if (!workout) return { title: 'Treino | Apexy' }

  let authorName = 'Atleta'
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', workout.patient_id)
    .maybeSingle()
  if (patient) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('name')
      .eq('id', patient.profile_id)
      .maybeSingle()
    if (prof?.name) authorName = prof.name
  }

  const title = `${authorName} • ${workout.title ?? 'Treino'} | Apexy`
  const parts: string[] = []
  if (workout.duration_min && workout.duration_min > 0) {
    parts.push(formatDuration(workout.duration_min))
  }
  parts.push('Treino registrado no Apexy')
  const description = parts.join(' • ')

  const images = workout.photo_url ? [workout.photo_url] : ['/brand/apexy-icon.png']

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      images,
      siteName: 'Apexy',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images,
    },
  }
}

export default async function WorkoutDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!me) redirect('/login')

  const { data: workout } = await supabase
    .from('workout_completions')
    .select('id, patient_id, title, duration_min, completed_at, notes, photo_url')
    .eq('id', id)
    .maybeSingle()

  if (!workout || !workout.completed_at) notFound()

  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', workout.patient_id)
    .maybeSingle()
  if (!patient) notFound()

  const { data: author } = await supabase
    .from('profiles')
    .select('user_id, name, avatar_url')
    .eq('id', patient.profile_id)
    .maybeSingle()
  if (!author) notFound()

  const [likesRes, commentsRes] = await Promise.all([
    supabase
      .from('workout_likes')
      .select('profile_id, created_at')
      .eq('workout_completion_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('workout_comments')
      .select('id, content, created_at, profile_id')
      .eq('workout_completion_id', id)
      .order('created_at', { ascending: true }),
  ])

  const likes = likesRes.data ?? []
  const commentsRaw = commentsRes.data ?? []
  const myLiked = likes.some(l => l.profile_id === me.id)

  const involvedProfileIds = [
    ...new Set([...likes.map(l => l.profile_id), ...commentsRaw.map(c => c.profile_id)]),
  ]

  const profById = new Map<string, { user_id: string; name: string; avatar_url: string | null }>()
  if (involvedProfileIds.length > 0) {
    const { data: profs } = await supabase
      .from('profiles')
      .select('id, user_id, name, avatar_url')
      .in('id', involvedProfileIds)
    // Shadow patients não comentam/curtem (não têm conta)
    for (const p of profs ?? []) {
      if (p.user_id === null) continue
      profById.set(p.id, {
        user_id: p.user_id,
        name: p.name ?? 'Atleta',
        avatar_url: p.avatar_url,
      })
    }
  }

  const likers = likes
    .map(l => {
      const p = profById.get(l.profile_id)
      if (!p) return null
      return { user_id: p.user_id, name: p.name, avatar_url: p.avatar_url }
    })
    .filter((x): x is { user_id: string; name: string; avatar_url: string | null } => x !== null)

  const comments: ThreadComment[] = commentsRaw.map(c => {
    const p = profById.get(c.profile_id)
    return {
      id: c.id,
      content: c.content,
      created_at: c.created_at,
      author_user_id: p?.user_id ?? '',
      author_name: p?.name ?? 'Atleta',
      author_avatar_url: p?.avatar_url ?? null,
      is_mine: c.profile_id === me.id,
    }
  })

  return (
    <div data-design="2.0" className="pb-40">
      <div className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-2">
          <Link
            href="/voce/feed"
            className="w-9 h-9 -ml-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-syne text-base font-bold text-text-primary">Treino</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-5">
        <article className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-5">
          <header className="flex items-center gap-3 mb-5">
            <Link href={`/voce/${author.user_id}`} className="flex items-center gap-3 flex-1 min-w-0">
              {author.avatar_url ? (

                <img
                  src={author.avatar_url}
                  alt={`Foto de ${author.name}`}
                  className="w-12 h-12 rounded-full object-cover border border-brand-primary-soft-30 flex-shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
                  <span className="font-syne font-extrabold text-brand-primary text-sm">
                    {getInitials(author.name ?? 'Atleta')}
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="font-semibold text-text-primary truncate">{author.name}</p>
                <p className="text-[11px] text-text-muted">{relativeTime(workout.completed_at)}</p>
              </div>
            </Link>
          </header>

          <div className="flex items-start gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.20), rgba(156,200,74,0.15))" }}>
              <Dumbbell size={20} className="text-brand-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-syne text-lg font-extrabold text-text-primary leading-tight">
                {workout.title ?? 'Treino'}
              </h2>
              <div className="flex items-center gap-3 mt-1.5 text-[12px] text-text-muted flex-wrap">
                {workout.duration_min != null && workout.duration_min > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} /> {formatDuration(workout.duration_min)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} /> {fullDate(workout.completed_at)}
                </span>
              </div>
            </div>
          </div>

          {workout.photo_url && (
            <div className="mt-4 -mx-5 sm:mx-0 sm:rounded-xl overflow-hidden border-y sm:border border-[var(--color-border)]">
              { }
              <img
                src={workout.photo_url}
                alt={`Foto do treino: ${workout.title ?? 'Treino'}`}
                className="w-full max-h-[640px] object-cover"
              />
            </div>
          )}

          {workout.notes && (
            <p className="text-[14px] text-text-primary/85 leading-relaxed mt-4 pt-4 border-t border-[var(--color-hairline)] whitespace-pre-line">
              {workout.notes}
            </p>
          )}

          <div className="mt-5 pt-4 border-t border-[var(--color-hairline)] flex items-center justify-between gap-2 flex-wrap">
            <WorkoutLikeButton
              workoutCompletionId={workout.id}
              initialLiked={myLiked}
              initialLikeCount={likers.length}
            />
            <ShareButton
              workoutId={workout.id}
              title={workout.title ?? 'Treino'}
              authorName={author.name ?? 'Atleta'}
            />
          </div>
        </article>

        {likers.length > 0 && (
          <section className="mt-5">
            <h3 className="font-syne text-xs font-bold text-text-muted uppercase tracking-[0.14em] mb-3">
              Curtidas
            </h3>
            <LikesPreview likers={likers} />
          </section>
        )}

        <section className="mt-6">
          <h3 className="font-syne text-xs font-bold text-text-muted uppercase tracking-[0.14em] mb-3">
            Comentários ({comments.length})
          </h3>
          <CommentThread workoutCompletionId={workout.id} initialComments={comments} />
        </section>
      </div>
    </div>
  )
}
