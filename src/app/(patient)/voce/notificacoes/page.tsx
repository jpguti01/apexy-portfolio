import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, UserPlus, Heart, MessageCircle, Bell } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { MarkAllReadButton } from './_components/mark-all-read-button'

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

interface NotificationRow {
  id: string
  type: string
  target_type: string | null
  target_id: string | null
  read_at: string | null
  created_at: string
  actor_id: string
}

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!me) redirect('/login')

  const { data: notificationsRaw } = await supabase
    .from('notifications')
    .select('id, type, target_type, target_id, read_at, created_at, actor_id')
    .eq('recipient_id', me.id)
    .order('created_at', { ascending: false })
    .limit(50)

  const notifications = (notificationsRaw ?? []) as NotificationRow[]
  const unreadCount = notifications.filter(n => n.read_at === null).length

  const actorIds = [...new Set(notifications.map(n => n.actor_id))]
  let actorMap = new Map<string, { user_id: string; name: string; avatar_url: string | null }>()

  if (actorIds.length > 0) {
    const { data: actors } = await supabase
      .from('profiles')
      .select('id, user_id, name, avatar_url')
      .in('id', actorIds)
    // Shadow patients (user_id null) não aparecem em notificações — não geram ações
    actorMap = new Map(
      (actors ?? [])
        .filter((a): a is typeof a & { user_id: string } => a.user_id !== null)
        .map(a => [a.id, {
          user_id: a.user_id,
          name: a.name ?? 'Atleta',
          avatar_url: a.avatar_url,
        }])
    )
  }

  return (
    <div data-design="2.0" className="pb-40">
      <div className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/voce"
              className="w-9 h-9 -ml-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
              aria-label="Voltar"
            >
              <ArrowLeft size={18} />
            </Link>
            <h1 className="font-syne text-base font-bold text-text-primary">Notificações</h1>
          </div>
          {unreadCount > 0 && <MarkAllReadButton />}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-5">
        {notifications.length === 0 ? (
          <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
              <Bell size={20} className="text-text-muted" />
            </div>
            <p className="font-syne font-bold text-text-primary mb-1">Tudo em dia</p>
            <p className="text-xs text-text-muted max-w-xs mx-auto">
              Você verá aqui quando alguém te seguir, curtir ou comentar nos seus treinos.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {notifications.map(n => {
              const actor = actorMap.get(n.actor_id)
              if (!actor) return null
              const isUnread = n.read_at === null
              const href = n.type === 'follow'
                ? `/voce/${actor.user_id}`
                : n.target_id
                ? `/voce/treino/${n.target_id}`
                : '/voce/feed'

              const icon = n.type === 'follow' ? UserPlus
                : n.type === 'like' ? Heart
                : MessageCircle
              const Icon = icon
              const iconColor = n.type === 'like'
                ? 'text-pink-400 bg-pink-500/10 border-pink-500/30'
                : n.type === 'comment'
                ? 'text-[#9cc84a] bg-[#9cc84a]/10 border-[#9cc84a]/30'
                : 'text-brand-primary bg-brand-primary-soft-10 border-brand-primary-soft-30'

              const message = n.type === 'follow' ? 'começou a te seguir'
                : n.type === 'like' ? 'curtiu seu treino'
                : 'comentou no seu treino'

              return (
                <li key={n.id}>
                  <Link
                    href={href}
                    className={
                      'flex items-center gap-3 p-3 rounded-2xl border transition-colors ' +
                      (isUnread
                        ? 'bg-brand-primary-soft-5 border-brand-primary-soft-20 hover:bg-brand-primary-soft-10'
                        : 'bg-[var(--material-card)] border-[var(--color-hairline)] hover:bg-[var(--material-control)]')
                    }
                  >
                    <div className="relative flex-shrink-0">
                      {actor.avatar_url ? (

                        <img
                          src={actor.avatar_url}
                          alt={actor.name}
                          className="w-11 h-11 rounded-full object-cover border border-[var(--color-border)]"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center">
                          <span className="font-syne font-extrabold text-brand-primary text-xs">
                            {getInitials(actor.name)}
                          </span>
                        </div>
                      )}
                      <div className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border ${iconColor} flex items-center justify-center bg-app-bg`}>
                        <Icon size={10} />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-text-primary">
                        <span className="font-semibold">{actor.name}</span>{' '}
                        <span className="text-text-muted">{message}</span>
                      </p>
                      <p className="text-[11px] text-text-muted mt-0.5">{relativeTime(n.created_at)}</p>
                    </div>
                    {isUnread && (
                      <div className="w-2 h-2 rounded-full bg-brand-primary flex-shrink-0" aria-label="Não lida" />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
