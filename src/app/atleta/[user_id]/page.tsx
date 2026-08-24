import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Dumbbell, Clock, MapPin, Sparkles, Crown, ExternalLink } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  formatDuration,
  formatNumber,
  startOfWeek,
  nDaysAgo,
  ymd,
  estimateCalories,
  memberSinceLabel,
  tierLabel,
  type Tier,
} from '@/app/(patient)/voce/_lib/stats'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ user_id: string }>
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

function fullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

async function loadAthlete(userId: string) {
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, user_id, name, avatar_url, role, subscription_tier, subscription_started_at, city, state, bio, is_public')
    .eq('user_id', userId)
    .maybeSingle()
  if (!profile || profile.is_public !== true || profile.role !== 'patient') return null

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  return { supabase, profile, patientId: patient?.id ?? null }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { user_id } = await params
  const ctx = await loadAthlete(user_id)
  if (!ctx) return { title: 'Atleta | Apexy' }

  const { profile } = ctx
  const name = profile.name ?? 'Atleta'
  const title = `${name} | Apexy`
  const location = [profile.city, profile.state].filter(Boolean).join(', ')
  const description = profile.bio
    ? profile.bio.slice(0, 160)
    : `Acompanhe os treinos de ${name}${location ? ` em ${location}` : ''} no Apexy.`
  const images = profile.avatar_url ? [profile.avatar_url] : ['/brand/apexy-icon.png']

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'profile',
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

export default async function AthleteStorefrontPage({ params }: PageProps) {
  const { user_id } = await params
  const ctx = await loadAthlete(user_id)
  if (!ctx) notFound()

  const { supabase, profile, patientId } = ctx

  const today = new Date()
  const weekStartStr = ymd(startOfWeek(today))
  const ninetyDaysAgoStr = ymd(nDaysAgo(90, today))

  let weekMinutes = 0
  let weekWorkouts = 0
  let totalActivities = 0
  let recent: Array<{
    id: string
    title: string | null
    duration_min: number | null
    completed_at: string
    photo_url: string | null
    notes: string | null
  }> = []

  if (patientId) {
    const [weekRes, totalRes, recentRes] = await Promise.all([
      supabase
        .from('workout_completions')
        .select('id, duration_min')
        .eq('patient_id', patientId)
        .gte('date', weekStartStr),
      supabase
        .from('workout_completions')
        .select('id', { count: 'exact', head: true })
        .eq('patient_id', patientId),
      supabase
        .from('workout_completions')
        .select('id, title, duration_min, completed_at, photo_url, notes')
        .eq('patient_id', patientId)
        .gte('date', ninetyDaysAgoStr)
        .order('completed_at', { ascending: false })
        .limit(12),
    ])

    weekMinutes = (weekRes.data ?? []).reduce((acc, w) => acc + (w.duration_min ?? 0), 0)
    weekWorkouts = weekRes.data?.length ?? 0
    totalActivities = totalRes.count ?? 0
    recent = (recentRes.data ?? [])
      .filter((r): r is typeof r & { completed_at: string } => r.completed_at != null)
  }

  const tier = (profile.subscription_tier ?? 'free') as Tier
  const memberSince = tier !== 'free' ? memberSinceLabel(profile.subscription_started_at) : null
  const location = [profile.city, profile.state].filter(Boolean).join(', ')
  const calories = estimateCalories(weekMinutes)
  const name = profile.name ?? 'Atleta'

  return (
    <div className="min-h-screen bg-app-bg text-white pb-24">
      {/* Top bar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center justify-between">
          <Link href="/" className="font-syne text-base font-bold tracking-tight text-white">
            Apexy
          </Link>
          <Link
            href="/login"
            className="text-[12px] font-syne font-bold px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] text-[#070B14] hover:scale-[1.02] transition-transform"
          >
            Entrar
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-2xl mx-auto px-5 pt-8">
        <div className="flex items-start gap-4 mb-5">
          {profile.avatar_url ? (

            <img
              src={profile.avatar_url}
              alt={`Foto de ${name}`}
              className="w-[88px] h-[88px] rounded-full object-cover border-2 border-[#d4f56a]/40"
            />
          ) : (
            <div className="w-[88px] h-[88px] rounded-full bg-[#d4f56a]/10 border-2 border-[#d4f56a]/40 flex items-center justify-center">
              <span className="font-syne font-extrabold text-[#d4f56a] text-2xl">
                {getInitials(name)}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0 pt-1">
            {memberSince && (
              <p className="font-syne text-[9px] tracking-[0.18em] uppercase text-[#d4f56a]/80 font-bold mb-1">
                {memberSince}
              </p>
            )}
            <h1 className="font-syne text-2xl font-extrabold leading-tight truncate">{name}</h1>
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

        {profile.bio && (
          <p className="text-[13px] text-text-primary/80 leading-relaxed mb-5 max-w-md">
            {profile.bio}
          </p>
        )}

        {/* Week summary */}
        <div className="grid grid-cols-3 gap-2 mb-7">
          <Stat label="Treinos / sem" value={formatNumber(weekWorkouts)} />
          <Stat label="Tempo / sem" value={weekMinutes > 0 ? formatDuration(weekMinutes) : '—'} />
          <Stat label="Total" value={formatNumber(totalActivities)} />
        </div>
      </section>

      {/* Recent workouts */}
      <section className="max-w-2xl mx-auto px-5">
        <h2 className="font-syne text-xs tracking-widest uppercase text-text-muted mb-3">
          Últimos treinos
        </h2>

        {recent.length === 0 ? (
          <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
              <Dumbbell size={20} className="text-text-muted" />
            </div>
            <p className="font-syne font-bold text-white mb-1">Sem treinos públicos</p>
            <p className="text-xs text-text-muted">As atividades aparecem aqui quando o atleta publicar treinos.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recent.map(w => (
              <article
                key={w.id}
                className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#d4f56a]/10 border border-[#d4f56a]/30 flex items-center justify-center flex-shrink-0">
                    <Dumbbell size={16} className="text-[#d4f56a]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white font-medium truncate">
                      {w.title ?? 'Treino'}
                    </p>
                    <div className="flex items-center gap-3 mt-0.5 text-[11px] text-text-muted flex-wrap">
                      {w.duration_min != null && w.duration_min > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={10} /> {formatDuration(w.duration_min)}
                        </span>
                      )}
                      <span>{fullDate(w.completed_at)}</span>
                    </div>
                  </div>
                </div>

                {w.photo_url && (
                  <div className="mt-3 -mx-4 sm:mx-0 sm:rounded-xl overflow-hidden">
                    { }
                    <img
                      src={w.photo_url}
                      alt={`Foto do treino: ${w.title ?? 'Treino'}`}
                      loading="lazy"
                      className="w-full max-h-[420px] object-cover"
                    />
                  </div>
                )}

                {w.notes && (
                  <p className="text-[13px] text-text-primary/85 leading-relaxed mt-3 whitespace-pre-line">
                    {w.notes}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}

        {weekMinutes > 0 && (
          <p className="text-[11px] text-text-muted/70 mt-4 text-center">
            ≈ {formatNumber(calories)} kcal queimadas esta semana
          </p>
        )}
      </section>

      {/* CTA */}
      <section className="max-w-2xl mx-auto px-5 mt-10">
        <div className="rounded-2xl bg-gradient-to-br from-[#d4f56a]/10 to-[#9cc84a]/10 border border-[#d4f56a]/30 p-6 text-center">
          <p className="font-syne text-lg font-extrabold text-white mb-1">
            Crie seu próprio Apexy
          </p>
          <p className="text-[13px] text-text-muted mb-4 max-w-sm mx-auto">
            Acompanhe treinos, nutrição e evolução com profissionais conectados.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-[13px] font-syne font-bold bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] text-[#070B14] active:scale-[0.97] transition-transform"
          >
            Começar agora <ExternalLink size={13} />
          </Link>
        </div>
      </section>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl px-3 py-3 text-center">
      <p className="font-syne text-[10px] uppercase tracking-[0.14em] text-text-muted mb-1">
        {label}
      </p>
      <p className="font-syne text-lg font-extrabold text-white numeric">{value}</p>
    </div>
  )
}
