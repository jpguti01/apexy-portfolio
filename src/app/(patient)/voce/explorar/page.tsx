import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Search, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { FollowButton } from '../_components/follow-button'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ q?: string }>
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

export default async function ExplorarPage({ searchParams }: PageProps) {
  const { q } = await searchParams
  const query = (q ?? '').trim()
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!me) redirect('/login')

  // Lista de profiles patient (exceto eu)
  let baseQuery = supabase
    .from('profiles')
    .select('id, user_id, name, avatar_url, city, state, subscription_tier, is_public')
    .eq('role', 'patient')
    .neq('id', me.id)
    .order('created_at', { ascending: false })
    .limit(40)

  if (query.length > 0) {
    baseQuery = baseQuery.ilike('name', `%${query}%`)
  }

  const { data: profiles } = await baseQuery
  const list = profiles ?? []

  // Quem eu já sigo (set para lookup)
  const ids = list.map(p => p.id)
  const { data: myFollows } = ids.length > 0
    ? await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', me.id)
        .in('following_id', ids)
    : { data: [] }

  const followingSet = new Set((myFollows ?? []).map(f => f.following_id))

  // Contagem de seguidores por profile (em uma query agregada — uma chamada)
  const { data: followerRows } = ids.length > 0
    ? await supabase
        .from('follows')
        .select('following_id')
        .in('following_id', ids)
    : { data: [] }

  const followerCount = new Map<string, number>()
  for (const row of followerRows ?? []) {
    followerCount.set(row.following_id, (followerCount.get(row.following_id) ?? 0) + 1)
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
          <h1 className="font-syne text-base font-bold text-text-primary">Explorar atletas</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-5">
        {/* Search box (uses GET form for SSR-friendly) */}
        <form method="GET" className="mb-5">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="Buscar pelo nome..."
              className="w-full pl-10 pr-4 py-3 bg-[var(--material-control)] border border-[var(--color-border)] rounded-xl text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-primary-soft-50 transition-colors"
            />
          </div>
        </form>

        {list.length === 0 ? (
          <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
              <Users size={20} className="text-text-muted" />
            </div>
            <p className="font-syne font-bold text-text-primary mb-1">
              {query ? 'Nada encontrado' : 'Sem atletas ainda'}
            </p>
            <p className="text-xs text-text-muted">
              {query ? `Nenhum atleta com "${query}".` : 'Volte mais tarde quando outros atletas se cadastrarem.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map(p => {
              const isFollowing = followingSet.has(p.id)
              const followers = followerCount.get(p.id) ?? 0
              const location = [p.city, p.state].filter(Boolean).join(', ')
              const tier = p.subscription_tier ?? 'free'
              return (
                <div
                  key={p.id}
                  className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-3 flex items-center gap-3"
                >
                  <Link
                    href={`/voce/${p.user_id}`}
                    className="flex items-center gap-3 flex-1 min-w-0"
                  >
                    {p.avatar_url ? (

                      <img
                        src={p.avatar_url}
                        alt={`Foto de ${p.name}`}
                        className="w-12 h-12 rounded-full object-cover border border-brand-primary-soft-30 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
                        <span className="font-syne font-extrabold text-brand-primary text-sm">
                          {getInitials(p.name ?? '')}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-text-primary text-sm truncate">{p.name ?? 'Atleta'}</p>
                        {tier !== 'free' && (
                          <span
                            className={`text-[8px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-full ${
                              tier === 'master'
                                ? 'bg-purple-500/15 text-purple-400'
                                : 'bg-orange-500/15 text-orange-400'
                            }`}
                          >
                            {tier}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-text-muted truncate">
                        {location || 'Sem localização'}
                        {' · '}
                        <span className="numeric">{followers}</span> seguidor{followers === 1 ? '' : 'es'}
                      </p>
                    </div>
                  </Link>
                  <FollowButton
                    myProfileId={me.id}
                    targetProfileId={p.id}
                    initialFollowing={isFollowing}
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
