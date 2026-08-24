export type AchievementTier =
  | 'bronze'
  | 'prata'
  | 'ouro'
  | 'platina'
  | 'diamante'
  | 'elite'
  | 'lenda'
  | 'surreal'

export interface TierConfig {
  slug: AchievementTier
  label: string
  minLevel: number
  maxLevel: number
  /** Cor primária em hex pra acentos visuais. */
  color: string
  /** Cor secundária pra gradient/fundo. */
  colorSoft: string
  /** Frase curta de personalidade (caption no hero). */
  tagline: string
  /** Nome de fantasia do rank, usado no mapa visual de progressao. */
  identity: string
  /** Beneficio emocional/produto que o usuario entende rapidamente. */
  promise: string
}

export const TIER_CONFIG: Record<AchievementTier, TierConfig> = {
  bronze: {
    slug: 'bronze',
    label: 'Bronze',
    minLevel: 1,
    maxLevel: 10,
    color: '#c08552',
    colorSoft: '#d4a373',
    tagline: 'Fundação vital sendo construída.',
    identity: 'Fundação Vital',
    promise: 'Primeiros check-ins, água e treinos que viram rotina.',
  },
  prata: {
    slug: 'prata',
    label: 'Prata',
    minLevel: 11,
    maxLevel: 16,
    color: '#c0c5cf',
    colorSoft: '#dde2e9',
    tagline: 'Movimento ficando natural.',
    identity: 'Movimento Harmônico',
    promise: 'Consistência semanal com menos fricção e mais presença.',
  },
  ouro: {
    slug: 'ouro',
    label: 'Ouro',
    minLevel: 17,
    maxLevel: 23,
    color: '#e3b15c',
    colorSoft: '#f4cb7e',
    tagline: 'Escolhas alimentares mais conscientes.',
    identity: 'Alimentação Consciente',
    promise: 'Refeições, hidratação e plano começam a conversar.',
  },
  platina: {
    slug: 'platina',
    label: 'Platina',
    minLevel: 24,
    maxLevel: 30,
    color: '#7fbcd2',
    colorSoft: '#a4d2e3',
    tagline: 'Mente firme quando a rotina aperta.',
    identity: 'Resiliência Mental',
    promise: 'Sono, treino e check-in sustentam o progresso real.',
  },
  diamante: {
    slug: 'diamante',
    label: 'Diamante',
    minLevel: 31,
    maxLevel: 37,
    color: '#a3d9ff',
    colorSoft: '#cbe9ff',
    tagline: 'Sua evolução puxa a comunidade junto.',
    identity: 'Conexão Comunitária',
    promise: 'Ranking, convites e desafios sociais ganham peso.',
  },
  elite: {
    slug: 'elite',
    label: 'Elite',
    minLevel: 38,
    maxLevel: 43,
    color: '#a855f7',
    colorSoft: '#d8b4fe',
    tagline: 'Propósito claro, execução afiada.',
    identity: 'Propósito & Clareza',
    promise: 'Seu plano vira referência para desafios mais difíceis.',
  },
  lenda: {
    slug: 'lenda',
    label: 'Lenda',
    minLevel: 44,
    maxLevel: 49,
    color: '#ef6f5f',
    colorSoft: '#f9a08f',
    tagline: 'Sabedoria prática acumulada.',
    identity: 'Sabedoria Ancestral',
    promise: 'Histórico, constância e liderança contam juntos.',
  },
  surreal: {
    slug: 'surreal',
    label: 'Surreal',
    minLevel: 50,
    maxLevel: 99,
    color: '#d4f56a',
    colorSoft: '#e5f99e',
    tagline: 'Ascensão holística dentro da Apexy.',
    identity: 'Ascensão Holística',
    promise: 'Topo do ecossistema: saúde, performance e comunidade.',
  },
}

export const ACHIEVEMENT_TIER_ORDER: AchievementTier[] = [
  'bronze',
  'prata',
  'ouro',
  'platina',
  'diamante',
  'elite',
  'lenda',
  'surreal',
]

/**
 * Normaliza valores legados que podem vir de eventos antigos, seeds ou cache.
 * A interface nova nao usa mais "iniciante" nem "apex_legend", mas manter essa
 * ponte evita tela quebrada para usuarios com payloads antigos no historico.
 */
export function normalizeAchievementTier(value: unknown): AchievementTier {
  if (typeof value !== 'string') return 'bronze'
  if (value === 'iniciante') return 'bronze'
  if (value === 'apex_legend') return 'surreal'
  if (ACHIEVEMENT_TIER_ORDER.includes(value as AchievementTier)) {
    return value as AchievementTier
  }
  return 'bronze'
}

/** Retorna o tier do level. Defensivo contra valores fora do range. */
export function getTierForLevel(level: number): AchievementTier {
  if (level <= 0) return 'bronze'
  for (const slug of ACHIEVEMENT_TIER_ORDER) {
    const cfg = TIER_CONFIG[slug]
    if (level >= cfg.minLevel && level <= cfg.maxLevel) return slug
  }
  return 'surreal'
}

/** Retorna o próximo tier + level de entrada. Surreal retorna null. */
export function getNextTier(
  tier: AchievementTier,
): { tier: AchievementTier; atLevel: number } | null {
  const idx = ACHIEVEMENT_TIER_ORDER.indexOf(tier)
  if (idx < 0 || idx >= ACHIEVEMENT_TIER_ORDER.length - 1) return null
  const next = ACHIEVEMENT_TIER_ORDER[idx + 1]
  return { tier: next, atLevel: TIER_CONFIG[next].minLevel }
}

/**
 * Progresso do paciente DENTRO da faixa do tier dele.
 * Útil pro anel concêntrico mostrar "quão perto do próximo tier".
 */
export function getTierProgressInRange(level: number): {
  tier: AchievementTier
  levelInTier: number
  totalLevelsInTier: number
  progress: number
} {
  const tier = getTierForLevel(level)
  const cfg = TIER_CONFIG[tier]
  const totalLevelsInTier = cfg.maxLevel - cfg.minLevel + 1
  const levelInTier = Math.max(0, Math.min(level - cfg.minLevel, totalLevelsInTier))
  const progress =
    tier === 'surreal'
      ? 1
      : Math.max(0, Math.min(1, levelInTier / totalLevelsInTier))
  return { tier, levelInTier, totalLevelsInTier, progress }
}
