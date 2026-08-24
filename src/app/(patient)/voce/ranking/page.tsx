import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Trophy, Medal, Crown, Users, Globe2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type Scope = 'amigos' | 'global'
type Period = 'semana' | 'mes'

interface SearchParams {
  scope?: string
  period?: string
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

function periodCutoff(period: Period): string {
  const days = period === 'semana' ? 7 : 30
  return new Date(Date.now() - days * 86_400_000).toISOString()
}

interface RankRow {
  patient_id: string
  count: number
  profile: {
    id: string
    user_id: string
    name: string
    avatar_url: string | null
    city: string | null
    state: string | null
  }
}

export default async function RankingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const sp = await searchParams
  const scope: Scope = sp.scope === 'global' ? 'global' : 'amigos'
  const period: Period = sp.period === 'mes' ? 'mes' : 'semana'

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!me) redirect('/login')

  // Universe de patients elegíveis
  let eligiblePatientIds: string[] = []

  if (scope === 'amigos') {
    const { data: followedRows } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', me.id)

    const followedProfileIds = (followedRows ?? []).map(r => r.following_id)

    // Inclui o próprio usuário no ranking de amigos
    const allProfileIds = [...followedProfileIds, me.id]

    const { data: pats } = await supabase
      .from('patients')
      .select('id')
      .in('profile_id', allProfileIds)
    eligiblePatientIds = (pats ?? []).map(p => p.id)
  } else {
    // Global: todos os patients de profiles públicos
    const { data: publicProfiles } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'patient')
      .eq('is_public', true)
    const publicProfileIds = (publicProfiles ?? []).map(p => p.id)
    if (publicProfileIds.length > 0) {
      const { data: pats } = await supabase
        .from('patients')
        .select('id')
        .in('profile_id', publicProfileIds)
      eligiblePatientIds = (pats ?? []).map(p => p.id)
    }
  }

  let ranking: RankRow[] = []

  if (eligiblePatientIds.length > 0) {
    const cutoff = periodCutoff(period)
    const { data: completions } = await supabase
      .from('workout_completions')
      .select('patient_id')
      .in('patient_id', eligiblePatientIds)
      .gte('completed_at', cutoff)

    const counts = new Map<string, number>()
    for (const c of (completions ?? [])) {
      counts.set(c.patient_id, (counts.get(c.patient_id) ?? 0) + 1)
    }

    const rankedPatientIds = [...counts.entries()]
      .filter(([, c]) => c > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 50)
      .map(([pid]) => pid)

    if (rankedPatientIds.length > 0) {
      const { data: pats } = await supabase
        .from('patients')
        .select('id, profile_id')
        .in('id', rankedPatientIds)
      const profileIds = (pats ?? []).map(p => p.profile_id)
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, user_id, name, avatar_url, city, state')
        .in('id', profileIds)

      const profById = new Map((profs ?? []).map(p => [p.id, p]))
      const patById = new Map((pats ?? []).map(p => [p.id, p]))

      ranking = rankedPatientIds.map(pid => {
        const pat = patById.get(pid)!
        const prof = profById.get(pat.profile_id)
        return prof
          ? {
              patient_id: pid,
              count: counts.get(pid) ?? 0,
              profile: {
                id: prof.id,
                user_id: prof.user_id,
                name: prof.name ?? 'Atleta',
                avatar_url: prof.avatar_url,
                city: prof.city,
                state: prof.state,
              },
            }
          : null
      }).filter((r): r is RankRow => r !== null)
    }
  }

  return (
    <div data-design="2.0" className="pb-40">
      {/* Top bar */}
      <div className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-2">
          <Link
            href="/voce"
            className="w-9 h-9 -ml-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-syne text-base font-bold text-text-primary">Ranking</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-5">
        {/* Tabs Scope */}
        <div className="flex items-center gap-1 p-1 bg-[var(--material-card)] border border-[var(--color-border)] rounded-full mb-3">
          <ScopeTab href={`?scope=amigos&period=${period}`} active={scope === 'amigos'} icon={<Users size={13} />}>
            Amigos
          </ScopeTab>
          <ScopeTab href={`?scope=global&period=${period}`} active={scope === 'global'} icon={<Globe2 size={13} />}>
            Global
          </ScopeTab>
        </div>

        {/* Tabs Period */}
        <div className="flex items-center gap-1 mb-5">
          <PeriodPill href={`?scope=${scope}&period=semana`} active={period === 'semana'}>
            Semana
          </PeriodPill>
          <PeriodPill href={`?scope=${scope}&period=mes`} active={period === 'mes'}>
            Mês
          </PeriodPill>
        </div>

        <p className="text-[11px] text-text-muted mb-3 px-1">
          {scope === 'amigos'
            ? 'Ranking entre você e quem você segue'
            : 'Ranking entre todos os atletas com perfil público'}
          {' '}— por treinos completados {period === 'semana' ? 'nos últimos 7 dias' : 'nos últimos 30 dias'}.
        </p>

        {ranking.length === 0 ? (
          <EmptyState scope={scope} />
        ) : (
          <div className="space-y-2">
            {ranking.map((row, i) => (
              <RankRowCard key={row.patient_id} row={row} rank={i + 1} isMe={row.profile.user_id === user.id} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ScopeTab({
  href,
  active,
  icon,
  children,
}: {
  href: string
  active: boolean
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={
        'flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-[12px] font-syne font-bold uppercase tracking-wider transition-all ' +
        (active
          ? 'bg-brand-primary text-on-primary'
          : 'text-text-muted hover:text-text-primary')
      }
    >
      {icon}
      {children}
    </Link>
  )
}

function PeriodPill({
  href,
  active,
  children,
}: {
  href: string
  active: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={
        'inline-flex items-center px-3 py-1.5 rounded-full text-[11px] font-syne font-bold uppercase tracking-wider transition-all ' +
        (active
          ? 'bg-[var(--material-active)] text-text-primary border border-[var(--color-border-mid)]'
          : 'text-text-muted hover:text-text-primary border border-transparent')
      }
    >
      {children}
    </Link>
  )
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <div data-design="2.0" className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-yellow-500/20">
        <Crown size={16} className="text-[#070B14]" />
      </div>
    )
  }
  if (rank === 2) {
    return (
      <div data-design="2.0" className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 flex items-center justify-center flex-shrink-0">
        <Medal size={16} className="text-[#070B14]" />
      </div>
    )
  }
  if (rank === 3) {
    return (
      <div data-design="2.0" className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-orange-700 flex items-center justify-center flex-shrink-0">
        <Medal size={16} className="text-[#070B14]" />
      </div>
    )
  }
  return (
    <div data-design="2.0" className="w-10 h-10 rounded-full bg-[var(--material-control)] border border-[var(--color-border)] flex items-center justify-center flex-shrink-0">
      <span className="font-syne font-extrabold text-text-muted text-sm numeric">{rank}</span>
    </div>
  )
}

function RankRowCard({ row, rank, isMe }: { row: RankRow; rank: number; isMe: boolean }) {
  const { profile, count } = row
  const location = [profile.city, profile.state].filter(Boolean).join(', ')

  return (
    <Link
      href={isMe ? '/voce' : `/voce/${profile.user_id}`}
      className={
        'flex items-center gap-3 p-3 rounded-2xl border transition-colors ' +
        (isMe
          ? 'bg-brand-primary-soft-5 border-brand-primary-soft-30'
          : 'bg-[var(--material-card)] border-[var(--color-border)] hover:bg-[var(--material-control)]')
      }
    >
      <RankBadge rank={rank} />
      {profile.avatar_url ? (

        <img
          src={profile.avatar_url}
          alt={`Foto de ${profile.name}`}
          className="w-11 h-11 rounded-full object-cover border border-[var(--color-border)] flex-shrink-0"
        />
      ) : (
        <div className="w-11 h-11 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
          <span className="font-syne font-extrabold text-brand-primary text-xs">
            {getInitials(profile.name)}
          </span>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-text-primary text-sm truncate">{profile.name}</p>
          {isMe && (
            <span className="text-[9px] font-bold tracking-[0.12em] uppercase px-1.5 py-0.5 rounded-full bg-brand-primary-soft-20 text-brand-primary">
              Você
            </span>
          )}
        </div>
        {location && <p className="text-[11px] text-text-muted truncate">{location}</p>}
      </div>
      <div className="text-right flex-shrink-0">
        <p className="font-syne text-lg font-extrabold text-text-primary numeric leading-none">{count}</p>
        <p className="text-[10px] text-text-muted uppercase tracking-wider mt-0.5">treinos</p>
      </div>
    </Link>
  )
}

function EmptyState({ scope }: { scope: Scope }) {
  return (
    <div data-design="2.0" className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
      <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
        <Trophy size={20} className="text-text-muted" />
      </div>
      <p className="font-syne font-bold text-text-primary mb-1">Sem registros no período</p>
      <p className="text-xs text-text-muted mb-4 max-w-xs mx-auto">
        {scope === 'amigos'
          ? 'Você e quem você segue ainda não registraram treinos por aqui. Que tal começar?'
          : 'Ninguém registrou treinos no período. Seja o primeiro!'}
      </p>
      <Link
        href="/treino"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-syne font-bold bg-brand-primary text-on-primary active:scale-[0.97] transition-transform"
      >
        Registrar treino
      </Link>
    </div>
  )
}
