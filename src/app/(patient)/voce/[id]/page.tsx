import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, MapPin, Crown, Sparkles, Lock } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { FollowButton } from '../_components/follow-button'
import { WeekStatsGrid } from '../_components/week-stats-grid'
import { ActivityChart } from '../_components/activity-chart'
import { TrophyRow } from '../_components/trophy-row'
import {
  computeWeeklyChart,
  estimateCalories,
  startOfWeek,
  nDaysAgo,
  ymd,
  tierLabel,
  memberSinceLabel,
  type Tier,
} from '../_lib/stats'

export const dynamic = 'force-dynamic'

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { id: targetUserId } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Auto-redireciona pra /voce se o id for o próprio usuário
  if (targetUserId === user.id) redirect('/voce')

  const { data: target } = await supabase
    .from('profiles')
    .select('id, user_id, name, avatar_url, role, subscription_tier, subscription_started_at, city, state, bio, is_public')
    .eq('user_id', targetUserId)
    .maybeSingle()

  if (!target) notFound()

  const { data: me } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!me) redirect('/login')

  // Conta seguidores/seguindo + verifica se eu sigo
  const [followersRes, followingRes, isFollowingRes] = await Promise.all([
    supabase
      .from('follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('following_id', target.id),
    supabase
      .from('follows')
      .select('following_id', { count: 'exact', head: true })
      .eq('follower_id', target.id),
    supabase
      .from('follows')
      .select('follower_id', { head: true, count: 'exact' })
      .eq('follower_id', me.id)
      .eq('following_id', target.id),
  ])

  const followersCount = followersRes.count ?? 0
  const followingCount = followingRes.count ?? 0
  const isFollowing = (isFollowingRes.count ?? 0) > 0

  const tier = (target.subscription_tier ?? 'free') as Tier
  const memberSince = tier !== 'free' ? memberSinceLabel(target.subscription_started_at) : null
  const location = [target.city, target.state].filter(Boolean).join(', ')

  // Perfil privado: só mostra cabeçalho com botão de follow
  if (!target.is_public) {
    return (
      <div data-design="2.0" className="pb-40">
        <PublicHeader
          targetName={target.name ?? 'Atleta'}
          avatarUrl={target.avatar_url ?? ''}
          location={location}
          memberSince={memberSince}
          tier={tier}
          followers={followersCount}
          following={followingCount}
          activities={0}
          followButton={
            <FollowButton
              myProfileId={me.id}
              targetProfileId={target.id}
              initialFollowing={isFollowing}
            />
          }
        />
        <div className="max-w-2xl mx-auto px-5">
          <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
              <Lock size={20} className="text-text-muted" />
            </div>
            <p className="font-syne font-bold text-text-primary mb-1">Perfil privado</p>
            <p className="text-xs text-text-muted">As atividades deste atleta não estão visíveis.</p>
          </div>
        </div>
      </div>
    )
  }

  // Carrega stats públicas (sem check-ins individuais)
  const today = new Date()
  const weekStartStr = ymd(startOfWeek(today))
  const twelveWeeksAgoStr = ymd(nDaysAgo(12 * 7, today))

  // Resolve patient_id do target
  const { data: targetPatient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', target.id)
    .maybeSingle()

  const patientId = targetPatient?.id

  let totalMinutes = 0
  let weekWorkoutsCount = 0
  let weekMeals = 0
  let totalActivities = 0
  let chartRows: Array<{ id: string; date: string; duration_min: number | null }> = []
  let unlockedTrophyIds: string[] = []

  if (patientId) {
    const [weekW, weekM, last12w, totalCount, unlockedRes] = await Promise.all([
      supabase
        .from('workout_completions')
        .select('id, duration_min, date')
        .eq('patient_id', patientId)
        .gte('date', weekStartStr),
      supabase
        .from('meal_completions')
        .select('id', { count: 'exact', head: true })
        .eq('patient_id', patientId)
        .gte('date', weekStartStr),
      supabase
        .from('workout_completions')
        .select('id, date, duration_min')
        .eq('patient_id', patientId)
        .gte('date', twelveWeeksAgoStr),
      supabase
        .from('workout_completions')
        .select('id', { count: 'exact', head: true })
        .eq('patient_id', patientId),
      supabase
        .from('user_trophies')
        .select('trophy_id')
        .eq('patient_id', patientId),
    ])

    totalMinutes = (weekW.data ?? []).reduce((acc, w) => acc + (w.duration_min ?? 0), 0)
    weekWorkoutsCount = weekW.data?.length ?? 0
    weekMeals = weekM.count ?? 0
    totalActivities = totalCount.count ?? 0
    chartRows = (last12w.data ?? [])
      .filter((w): w is { id: string; date: string; duration_min: number | null } => w.date != null)
      .map(w => ({ id: w.id, date: w.date, duration_min: w.duration_min }))
    unlockedTrophyIds = (unlockedRes.data ?? []).map(r => r.trophy_id)
  }

  const { data: catalogRes } = await supabase
    .from('trophies')
    .select('id, threshold, label, color, display_order')
    .order('display_order', { ascending: true })
  const trophyCatalog = catalogRes ?? []

  const calories = estimateCalories(totalMinutes)
  const chartData = computeWeeklyChart(chartRows, 12)

  return (
    <div data-design="2.0" className="pb-40">
      <PublicHeader
        targetName={target.name ?? 'Atleta'}
        avatarUrl={target.avatar_url ?? ''}
        location={location}
        memberSince={memberSince}
        tier={tier}
        followers={followersCount}
        following={followingCount}
        activities={totalActivities}
        bio={target.bio ?? ''}
        followButton={
          <FollowButton
            myProfileId={me.id}
            targetProfileId={target.id}
            initialFollowing={isFollowing}
          />
        }
      />

      <div className="max-w-2xl mx-auto px-5 space-y-4">
        <div>
          <p className="font-syne text-xs tracking-widest uppercase text-text-muted mb-2">
            Esta semana
          </p>
          <WeekStatsGrid
            minutes={totalMinutes}
            workouts={weekWorkoutsCount}
            calories={calories}
            meals={weekMeals}
          />
        </div>

        <ActivityChart data={chartData} />

        <TrophyRow
          catalog={trophyCatalog}
          unlockedIds={new Set(unlockedTrophyIds)}
          ctaHref={`/voce/${target.user_id}`}
        />
      </div>
    </div>
  )
}

// ── Cabeçalho público (sem upload, sem link de configurações) ────────────────

interface HeaderProps {
  targetName: string
  avatarUrl: string
  location: string
  memberSince: string | null
  tier: Tier
  followers: number
  following: number
  activities: number
  bio?: string
  followButton: React.ReactNode
}

function PublicHeader({
  targetName,
  avatarUrl,
  location,
  memberSince,
  tier,
  followers,
  following,
  activities,
  bio,
  followButton,
}: HeaderProps) {
  return (
    <div data-design="2.0" className="relative pb-6">
      {/* Top bar: back + nome + (slot pra ações futuras) */}
      <div className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center justify-between">
          <Link
            href="/voce"
            className="w-9 h-9 -ml-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-syne text-base font-bold text-text-primary truncate max-w-[60%]">{targetName}</h1>
          <div className="w-9 h-9" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-6">
        <div className="flex items-start gap-4 mb-5">
          {avatarUrl ? (

            <img
              src={avatarUrl}
              alt={`Foto de ${targetName}`}
              className="w-[88px] h-[88px] rounded-full object-cover border-2 border-brand-primary-soft-40"
            />
          ) : (
            <div className="w-[88px] h-[88px] rounded-full bg-brand-primary-soft-10 border-2 border-brand-primary-soft-40 flex items-center justify-center">
              <span className="font-syne font-extrabold text-brand-primary text-2xl">
                {getInitials(targetName)}
              </span>
            </div>
          )}

          <div className="flex-1 min-w-0 pt-1">
            {memberSince && (
              <p className="font-syne text-[9px] tracking-[0.18em] uppercase text-brand-primary/80 font-bold mb-1">
                {memberSince}
              </p>
            )}
            <div className="flex items-start gap-2">
              <h2 className="font-syne text-2xl font-extrabold text-text-primary leading-tight truncate flex-1">
                {targetName}
              </h2>
              {followButton}
            </div>
            {location && (
              <p className="text-xs text-text-muted mt-1 flex items-center gap-1">
                <MapPin size={11} /> {location}
              </p>
            )}
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              {tier === 'master' ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-[0.12em] px-2.5 py-1 rounded-full bg-gradient-to-r from-purple-500/20 to-purple-700/20 border border-purple-500/40 text-purple-400 uppercase">
                  <Sparkles size={10} /> {tierLabel(tier)}
                </span>
              ) : tier === 'pro' ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-[0.12em] px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/40 text-orange-400 uppercase">
                  <Crown size={10} /> {tierLabel(tier)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-[0.12em] px-2.5 py-1 rounded-full bg-[var(--material-control)] border border-[var(--color-border)] text-text-muted uppercase">
                  {tierLabel(tier)}
                </span>
              )}
            </div>
          </div>
        </div>

        {bio && (
          <p className="text-[13px] text-text-primary/80 leading-relaxed mb-4 max-w-md">
            {bio}
          </p>
        )}

        <div className="flex items-center gap-7 mb-2">
          <div>
            <p className="font-syne text-xs text-text-muted">Seguindo</p>
            <p className="font-syne text-base font-extrabold text-text-primary numeric">{following}</p>
          </div>
          <div>
            <p className="font-syne text-xs text-text-muted">Seguidores</p>
            <p className="font-syne text-base font-extrabold text-text-primary numeric">{followers}</p>
          </div>
          <div>
            <p className="font-syne text-xs text-text-muted">Atividades</p>
            <p className="font-syne text-base font-extrabold text-text-primary numeric">{activities}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
