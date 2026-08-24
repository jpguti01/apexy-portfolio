export type Tier = 'free' | 'pro' | 'master'

export const TEMPLATE_BOOTSTRAP_THRESHOLD = 50

export const REGEN_COOLDOWN_DAYS: Record<Exclude<Tier, 'free'>, number> = {
  pro: 45,
  master: 0,
}

export const REGEN_BANNER_AFTER_DAYS: Record<Exclude<Tier, 'free'>, number> = {
  pro: 50,
  master: 45,
}

const MS_PER_DAY = 24 * 3600 * 1000

function daysSince(date: Date): number {
  return (Date.now() - date.getTime()) / MS_PER_DAY
}

export function canRegenerate(tier: Tier, lastRegenAt: Date | null): boolean {
  if (tier === 'free') return false
  if (tier === 'master') return true
  if (lastRegenAt === null) return true
  return daysSince(lastRegenAt) >= REGEN_COOLDOWN_DAYS.pro
}

export function daysUntilRegenAllowed(tier: Tier, lastRegenAt: Date | null): number {
  if (tier === 'free') return Number.POSITIVE_INFINITY
  if (canRegenerate(tier, lastRegenAt)) return 0
  if (lastRegenAt === null) return 0
  const cooldown = REGEN_COOLDOWN_DAYS[tier as 'pro']
  const elapsed = daysSince(lastRegenAt)
  return Math.ceil(cooldown - elapsed)
}

export function shouldShowRegenBanner(tier: Tier, lastRegenAt: Date | null): boolean {
  if (tier === 'free') return false
  if (lastRegenAt === null) return false
  const threshold = REGEN_BANNER_AFTER_DAYS[tier as 'pro' | 'master']
  return daysSince(lastRegenAt) >= threshold
}
