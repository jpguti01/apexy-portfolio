type Tier = 'free' | 'pro' | 'master'

interface PoolEntry {
  id: string
  slug: string
  is_active: boolean
  tier_floor: Tier
}

const TIER_RANK: Record<Tier, number> = { free: 0, pro: 1, master: 2 }

export function pickQuestTemplate(
  pool: PoolEntry[],
  recentSlugs: string[],
  patientTier: Tier,
): PoolEntry | null {
  const eligible = pool.filter(
    (t) => t.is_active && TIER_RANK[t.tier_floor] <= TIER_RANK[patientTier],
  )

  if (eligible.length === 0) return null

  const recentSet = new Set(recentSlugs)
  const fresh = eligible.filter((t) => !recentSet.has(t.slug))
  const candidates = fresh.length > 0 ? fresh : eligible

  return candidates[Math.floor(Math.random() * candidates.length)]!
}
