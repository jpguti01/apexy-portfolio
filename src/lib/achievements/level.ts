const GROWTH_RATE = 1.15
const BASE_COST = 100
const SOFT_CAP_LEVEL = 50

/**
 * Reflete EXATAMENTE compute_level_from_xp(p_xp) do PostgreSQL.
 * Mudança aqui exige migration nova com função SQL atualizada
 * (e vice-versa). Os tests garantem paridade.
 */
export function computeLevelFromXp(xp: number): number {
  if (xp <= 0) return 1
  let cumXp = 0
  let nextCost = BASE_COST
  let lv = 1
  while (cumXp + Math.round(nextCost) <= xp && lv < SOFT_CAP_LEVEL) {
    cumXp += Math.round(nextCost)
    lv += 1
    nextCost *= GROWTH_RATE
  }
  return lv
}

/**
 * XP cumulativo necessário pra ALCANÇAR o nível N (ou seja,
 * piso de XP do nível N). getXpToReachLevel(1) = 0.
 */
export function getXpToReachLevel(level: number): number {
  if (level <= 1) return 0
  const cap = Math.min(level, SOFT_CAP_LEVEL)
  let cumXp = 0
  let cost = BASE_COST
  for (let lv = 1; lv < cap; lv++) {
    cumXp += Math.round(cost)
    cost *= GROWTH_RATE
  }
  return cumXp
}

/**
 * Custo (em XP) pra subir do nivel atual pro próximo.
 * Lv.50 (cap) retorna 0.
 */
export function getXpForNextLevel(currentLevel: number): number {
  if (currentLevel >= SOFT_CAP_LEVEL) return 0
  if (currentLevel < 1) return BASE_COST
  return Math.round(BASE_COST * Math.pow(GROWTH_RATE, currentLevel - 1))
}

/**
 * Progresso dentro do nível atual: piso, custo total, fração [0..1].
 */
export function getXpProgressInLevel(xp: number): {
  currentLevel: number
  xpInLevel: number
  xpForNextLevel: number
  progress: number
} {
  const currentLevel = computeLevelFromXp(xp)
  const floor = getXpToReachLevel(currentLevel)
  const xpInLevel = Math.max(0, xp - floor)
  const xpForNextLevel = getXpForNextLevel(currentLevel)
  const progress = xpForNextLevel > 0 ? xpInLevel / xpForNextLevel : 1
  return { currentLevel, xpInLevel, xpForNextLevel, progress }
}
