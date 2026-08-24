import Link from 'next/link'
import { Settings, MapPin, Crown, Sparkles, Users, Rss, Trophy, Flame, Award } from 'lucide-react'
import { AvatarUpload } from './avatar-upload'
import { NotificationsBell } from './notifications-bell'
import { ShareProfileButton } from './share-profile-button'
import { ThemeToggleButton } from '@/components/theme/theme-toggle-button'
import { TierBadge } from '@/components/patient/tier/tier-badge'
import { memberSinceLabel, type Tier } from '../_lib/stats'
import type { AchievementTier } from '@/lib/achievements/tiers'
import { FOUNDER_PIONEER_BADGE_ID } from '@/lib/catalog/pioneer-constants'
import { formatDisplayName, initialsFromName } from '@/lib/display/name'

interface Props {
  userId: string
  name: string
  avatarUrl: string
  city: string
  state: string
  bio: string
  tier: Tier
  subscriptionStartedAt: string | null
  level: number
  followers: number
  following: number
  activities: number
  weeklyStreak: number
  isPublic: boolean
  /** Tier de conquista (Iniciante → Apex Legend) baseado no level. */
  achievementTier: AchievementTier
  /** Conquistas desbloqueadas / total. Quando total=0, esconde a chip. */
  unlockedTrophiesCount: number
  totalTrophiesCount: number
  /** Streak diário consecutivo (dias). 0 esconde a chip. */
  dailyStreak: number
  /** Badges públicas gravadas em profiles.public_badges. */
  publicBadges: string[]
}

export function ProfileHeader({
  userId,
  name,
  avatarUrl,
  city,
  state,
  bio,
  tier,
  subscriptionStartedAt,
  level,
  followers,
  following,
  activities,
  weeklyStreak,
  isPublic,
  achievementTier,
  unlockedTrophiesCount,
  totalTrophiesCount,
  dailyStreak,
  publicBadges,
}: Props) {
  const isPaid = tier !== 'free'
  const memberSince = isPaid ? memberSinceLabel(subscriptionStartedAt) : null
  const location = [city, state].filter(Boolean).join(', ')
  const hasPioneerBadge = publicBadges.includes(FOUNDER_PIONEER_BADGE_ID)
  const displayName = formatDisplayName(name, 'Atleta Apexy')

  return (
    <div className="relative pb-6">
      {/* Top bar */}
      <div className="sticky top-0 z-30 backdrop-blur-md bg-[var(--color-bg)]/85 border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center justify-between">
          <h1 className="font-syne text-base font-bold text-text-primary">Você</h1>
          <div className="flex items-center gap-1">
            <ThemeToggleButton variant="ghost" />
            <NotificationsBell />
            <ShareProfileButton userId={userId} initialIsPublic={isPublic} />
            <Link
              href="/voce/feed"
              className="w-9 h-9 rounded-full hover:bg-[var(--material-control)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
              aria-label="Feed"
            >
              <Rss size={16} />
            </Link>
            <Link
              href="/voce/ranking"
              className="w-9 h-9 rounded-full hover:bg-[var(--material-control)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
              aria-label="Ranking"
            >
              <Trophy size={16} />
            </Link>
            <Link
              href="/voce/explorar"
              className="w-9 h-9 rounded-full hover:bg-[var(--material-control)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
              aria-label="Explorar atletas"
            >
              <Users size={16} />
            </Link>
            <Link
              href="/conta"
              className="w-9 h-9 rounded-full hover:bg-[var(--material-control)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
              aria-label="Configurações da conta"
            >
              <Settings size={17} />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-6">
        {/* Avatar + Name + Plan badge */}
        <div className="flex items-start gap-4 mb-5">
          <AvatarUpload
            userId={userId}
            initialUrl={avatarUrl}
            initials={initialsFromName(displayName, 'AA')}
            size={88}
          />
          <div className="flex-1 min-w-0 pt-1">
            {memberSince && (
              <p className="font-syne text-[9px] tracking-[0.18em] uppercase text-brand-primary/80 font-bold mb-1">
                {memberSince}
              </p>
            )}
            <h2 className="font-syne text-2xl font-extrabold text-text-primary leading-tight truncate">
              {displayName}
            </h2>
            {location && (
              <p className="text-xs text-text-muted mt-1 flex items-center gap-1">
                <MapPin size={11} /> {location}
              </p>
            )}
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              {tier === 'master' ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-[0.12em] px-2.5 py-1 rounded-full bg-gradient-to-r from-purple-500/20 to-purple-700/20 border border-purple-500/40 text-purple-400 uppercase">
                  <Sparkles size={10} /> Master
                </span>
              ) : tier === 'pro' ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-[0.12em] px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/40 text-orange-400 uppercase">
                  <Crown size={10} /> Pro
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-[0.12em] px-2.5 py-1 rounded-full bg-[var(--material-control)] border border-[var(--color-border)] text-text-muted uppercase">
                  Free
                </span>
              )}
              <Link
                href="/conquistas"
                aria-label={`Tier ${achievementTier} · Nível ${level}`}
                className="inline-flex items-center rounded-full pl-1 pr-2.5 py-0.5 bg-[var(--material-control)] border border-[var(--color-border)] hover:bg-[var(--material-active)] transition-colors"
              >
                <TierBadge tier={achievementTier} level={level} size="sm" />
              </Link>
              {totalTrophiesCount > 0 && (
                <Link
                  href="/conquistas"
                  aria-label={`${unlockedTrophiesCount} de ${totalTrophiesCount} conquistas desbloqueadas`}
                  className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.06em] px-2.5 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/30 text-brand-primary hover:bg-brand-primary/15 transition-colors"
                >
                  <Trophy size={11} className="flex-shrink-0" />
                  <span className="numeric">{unlockedTrophiesCount}</span>
                  <span className="text-brand-primary/60">/{totalTrophiesCount}</span>
                </Link>
              )}
              {hasPioneerBadge && (
                <span
                  aria-label="Selo Pioneiro Fundadores Apexy"
                  className="inline-flex items-center gap-1 text-[10px] font-black tracking-[0.08em] px-2.5 py-1 rounded-full bg-amber-300/[0.12] border border-amber-300/35 text-amber-300 uppercase"
                >
                  <Award size={11} className="flex-shrink-0" />
                  Pioneiro
                </span>
              )}
              {dailyStreak > 0 && (
                <span
                  aria-label={`${dailyStreak} dias seguidos de atividade`}
                  className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.06em] px-2.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400"
                >
                  <Flame size={11} className="flex-shrink-0" />
                  <span className="numeric">{dailyStreak}</span>
                  <span className="text-orange-400/60">{dailyStreak === 1 ? 'dia' : 'dias'}</span>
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

        <div className="flex items-center gap-7 mb-2 flex-wrap">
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
          {weeklyStreak > 0 && (
            <div>
              <p className="font-syne text-xs text-text-muted">Sequência semanal</p>
              <p className="font-syne text-base font-extrabold text-text-primary numeric">{weeklyStreak}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
