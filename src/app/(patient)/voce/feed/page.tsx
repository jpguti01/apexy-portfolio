import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Dumbbell, Clock, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatDuration } from '../_lib/stats'
import { RankingMini, type MiniRankRow } from '../_components/ranking-mini'
import { FeedActions } from './_components/feed-actions'

export const dynamic = 'force-dynamic'

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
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

export default async function FeedPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!me) redirect('/login')

  // Profiles que sigo
  const { data: followedRows } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', me.id)

  const followedProfileIds = (followedRows ?? []).map(r => r.following_id)

  if (followedProfileIds.length === 0) {
    return (
      <FeedShell>
        <EmptyFollow />
      </FeedShell>
    )
  }

  // Resolve patient_ids dos perfis seguidos + dados de cada profile pra mostrar no card
  const { data: followedProfiles } = await supabase
    .from('profiles')
    .select('id, user_id, name, avatar_url, patients(id)')
    .in('id', followedProfileIds)

  const profileByPatientId = new Map<string, {
    user_id: string
    name: string
    avatar_url: string | null
  }>()
  const patientIds: string[] = []
  for (const p of (followedProfiles ?? [])) {
    if (p.user_id === null) continue // shadow patients (unclaimed) ficam fora do feed social
    const pats = (p.patients ?? []) as Array<{ id: string }>
    for (const pat of pats) {
      patientIds.push(pat.id)
      profileByPatientId.set(pat.id, {
        user_id: p.user_id,
        name: p.name ?? 'Atleta',
        avatar_url: p.avatar_url,
      })
    }
  }

  if (patientIds.length === 0) {
    return (
      <FeedShell>
        <EmptyFollow note="As pessoas que você segue ainda não registraram treinos." />
      </FeedShell>
    )
  }

  // Últimos 30 treinos dos patients seguidos
  const { data: completions } = await supabase
    .from('workout_completions')
    .select('id, patient_id, title, duration_min, completed_at, photo_url')
    .in('patient_id', patientIds)
    .order('completed_at', { ascending: false })
    .limit(30)

  const items = (completions ?? []).filter(c => c.completed_at != null)
  const itemIds = items.map(i => i.id)

  // Likes e comentários agregados pra cada item visível
  const likeCountMap = new Map<string, number>()
  const myLikedSet = new Set<string>()
  const commentCountMap = new Map<string, number>()

  if (itemIds.length > 0) {
    const [likesRes, commentsRes] = await Promise.all([
      supabase
        .from('workout_likes')
        .select('workout_completion_id, profile_id')
        .in('workout_completion_id', itemIds),
      supabase
        .from('workout_comments')
        .select('workout_completion_id')
        .in('workout_completion_id', itemIds),
    ])

    for (const row of (likesRes.data ?? [])) {
      likeCountMap.set(row.workout_completion_id, (likeCountMap.get(row.workout_completion_id) ?? 0) + 1)
      if (row.profile_id === me.id) myLikedSet.add(row.workout_completion_id)
    }
    for (const row of (commentsRes.data ?? [])) {
      commentCountMap.set(row.workout_completion_id, (commentCountMap.get(row.workout_completion_id) ?? 0) + 1)
    }
  }

  // Mini ranking semanal entre amigos (eu + seguidos)
  const myPatientId = await (async () => {
    const { data } = await supabase.from('patients').select('id').eq('profile_id', me.id).maybeSingle()
    return data?.id ?? null
  })()
  const allPatientIds = myPatientId ? [...patientIds, myPatientId] : patientIds
  const weekCutoff = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const { data: weekCompletions } = await supabase
    .from('workout_completions')
    .select('patient_id')
    .in('patient_id', allPatientIds)
    .gte('completed_at', weekCutoff)

  const weekCounts = new Map<string, number>()
  for (const w of (weekCompletions ?? [])) {
    weekCounts.set(w.patient_id, (weekCounts.get(w.patient_id) ?? 0) + 1)
  }
  const myProfileLite = await (async () => {
    const { data } = await supabase
      .from('profiles')
      .select('user_id, name, avatar_url')
      .eq('id', me.id)
      .single()
    return data
  })()
  if (myProfileLite && myPatientId && myProfileLite.user_id !== null) {
    profileByPatientId.set(myPatientId, {
      user_id: myProfileLite.user_id,
      name: myProfileLite.name ?? 'Você',
      avatar_url: myProfileLite.avatar_url,
    })
  }
  const topMini: MiniRankRow[] = [...weekCounts.entries()]
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([pid, count]) => {
      const author = profileByPatientId.get(pid)
      if (!author) return null
      return {
        user_id: author.user_id,
        name: author.name,
        avatar_url: author.avatar_url,
        count,
        isMe: author.user_id === user.id,
      }
    })
    .filter((r): r is MiniRankRow => r !== null)

  if (items.length === 0) {
    return (
      <FeedShell>
        {topMini.length > 0 && <RankingMini top={topMini} periodLabel="Últimos 7 dias" />}
        <EmptyFollow note="As pessoas que você segue ainda não registraram treinos." />
      </FeedShell>
    )
  }

  return (
    <FeedShell>
      {topMini.length > 0 && <RankingMini top={topMini} periodLabel="Últimos 7 dias" />}
      <div className="space-y-3">
        {items.map(c => {
          const author = profileByPatientId.get(c.patient_id)
          if (!author) return null
          return (
            <article
              key={c.id}
              className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-4"
            >
              <header className="flex items-center gap-3 mb-3">
                <Link href={`/voce/${author.user_id}`} className="flex items-center gap-3 flex-1 min-w-0">
                  {author.avatar_url ? (

                    <img
                      src={author.avatar_url}
                      alt={`Foto de ${author.name}`}
                      className="w-10 h-10 rounded-full object-cover border border-brand-primary-soft-30 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
                      <span className="font-syne font-extrabold text-brand-primary text-xs">
                        {getInitials(author.name)}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-text-primary text-sm truncate">{author.name}</p>
                    <p className="text-[11px] text-text-muted">
                      {relativeTime(c.completed_at as string)}
                    </p>
                  </div>
                </Link>
              </header>

              <Link
                href={`/voce/treino/${c.id}`}
                className="flex items-center gap-3 pl-1 -mx-1 px-1 py-1 rounded-lg hover:bg-[var(--material-card)] transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
                  <Dumbbell size={16} className="text-brand-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-text-primary font-medium truncate">{c.title ?? 'Treino'}</p>
                  {c.duration_min != null && c.duration_min > 0 && (
                    <p className="text-[11px] text-text-muted flex items-center gap-1 mt-0.5">
                      <Clock size={10} /> {formatDuration(c.duration_min)}
                    </p>
                  )}
                </div>
              </Link>

              {c.photo_url && (
                <Link
                  href={`/voce/treino/${c.id}`}
                  className="block mt-3 -mx-4 sm:mx-0 sm:rounded-xl overflow-hidden"
                >
                  { }
                  <img
                    src={c.photo_url}
                    alt={`Foto do treino: ${c.title ?? 'Treino'}`}
                    loading="lazy"
                    className="w-full max-h-[420px] object-cover"
                  />
                </Link>
              )}

              <FeedActions
                workoutCompletionId={c.id}
                initialLiked={myLikedSet.has(c.id)}
                initialLikeCount={likeCountMap.get(c.id) ?? 0}
                initialCommentCount={commentCountMap.get(c.id) ?? 0}
              />
            </article>
          )
        })}
      </div>
    </FeedShell>
  )
}

// ── shells ───────────────────────────────────────────────────────────────────

function FeedShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-design="2.0" className="pb-40">
      <div className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-2">
          <Link
            href="/voce"
            className="w-9 h-9 -ml-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-syne text-base font-bold text-text-primary">Feed</h1>
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-5 pt-5">
        {children}
      </div>
    </div>
  )
}

function EmptyFollow({ note }: { note?: string }) {
  return (
    <div data-design="2.0" className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
      <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
        <Users size={20} className="text-text-muted" />
      </div>
      <p className="font-syne font-bold text-text-primary mb-1">Feed vazio</p>
      <p className="text-xs text-text-muted mb-4 max-w-xs mx-auto">
        {note ?? 'Comece a seguir outros atletas para ver as atividades aqui.'}
      </p>
      <Link
        href="/voce/explorar"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-syne font-bold bg-brand-primary text-on-primary active:scale-[0.97] transition-transform"
      >
        Explorar atletas
      </Link>
    </div>
  )
}
