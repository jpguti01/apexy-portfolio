import { describe, expect, it } from 'vitest'
import {
  ACHIEVEMENT_TIER_ORDER,
  TIER_CONFIG,
  getNextTier,
  getTierForLevel,
  getTierProgressInRange,
  normalizeAchievementTier,
} from './tiers'

describe('TIER_CONFIG', () => {
  it('tem 8 ranks proprietarios', () => {
    expect(ACHIEVEMENT_TIER_ORDER).toEqual([
      'bronze',
      'prata',
      'ouro',
      'platina',
      'diamante',
      'elite',
      'lenda',
      'surreal',
    ])
    expect(Object.keys(TIER_CONFIG)).toHaveLength(8)
  })

  it('cobre todos os levels de 1 a 99 sem gaps', () => {
    const allLevels = new Set<number>()
    for (const cfg of Object.values(TIER_CONFIG)) {
      for (let lv = cfg.minLevel; lv <= cfg.maxLevel; lv++) {
        allLevels.add(lv)
      }
    }

    for (let lv = 1; lv <= 99; lv++) {
      expect(allLevels.has(lv)).toBe(true)
    }
  })

  it('tiers nao se sobrepoem', () => {
    const ranges = Object.values(TIER_CONFIG).map((c) => [c.minLevel, c.maxLevel])
    ranges.sort((a, b) => a[0] - b[0])
    for (let i = 1; i < ranges.length; i++) {
      expect(ranges[i][0]).toBeGreaterThan(ranges[i - 1][1])
    }
  })
})

describe('getTierForLevel', () => {
  it('mapeia Bronze como entrada', () => {
    expect(getTierForLevel(1)).toBe('bronze')
    expect(getTierForLevel(10)).toBe('bronze')
  })

  it('mapeia os ranks intermediarios', () => {
    expect(getTierForLevel(11)).toBe('prata')
    expect(getTierForLevel(17)).toBe('ouro')
    expect(getTierForLevel(24)).toBe('platina')
    expect(getTierForLevel(31)).toBe('diamante')
    expect(getTierForLevel(38)).toBe('elite')
    expect(getTierForLevel(44)).toBe('lenda')
  })

  it('mapeia Surreal como topo defensivo', () => {
    expect(getTierForLevel(50)).toBe('surreal')
    expect(getTierForLevel(99)).toBe('surreal')
    expect(getTierForLevel(120)).toBe('surreal')
  })

  it('level zero ou negativo cai para Bronze', () => {
    expect(getTierForLevel(0)).toBe('bronze')
    expect(getTierForLevel(-1)).toBe('bronze')
  })
})

describe('getNextTier', () => {
  it('Bronze leva para Prata', () => {
    expect(getNextTier('bronze')).toEqual({
      tier: 'prata',
      atLevel: 11,
    })
  })

  it('Ouro leva para Platina', () => {
    expect(getNextTier('ouro')).toEqual({
      tier: 'platina',
      atLevel: 24,
    })
  })

  it('Surreal nao tem proximo rank', () => {
    expect(getNextTier('surreal')).toBeNull()
  })
})

describe('getTierProgressInRange', () => {
  it('Lv.1 comeca Bronze em 0%', () => {
    const r = getTierProgressInRange(1)
    expect(r.tier).toBe('bronze')
    expect(r.levelInTier).toBe(0)
    expect(r.totalLevelsInTier).toBe(10)
    expect(r.progress).toBeCloseTo(0, 5)
  })

  it('Lv.10 fecha 9/10 da faixa Bronze antes da virada', () => {
    const r = getTierProgressInRange(10)
    expect(r.tier).toBe('bronze')
    expect(r.levelInTier).toBe(9)
    expect(r.totalLevelsInTier).toBe(10)
    expect(r.progress).toBeCloseTo(9 / 10, 5)
  })

  it('Lv.50 Surreal mostra progresso completo', () => {
    const r = getTierProgressInRange(50)
    expect(r.tier).toBe('surreal')
    expect(r.progress).toBe(1)
  })
})

describe('normalizeAchievementTier', () => {
  it('converte payloads legados para ranks novos', () => {
    expect(normalizeAchievementTier('iniciante')).toBe('bronze')
    expect(normalizeAchievementTier('apex_legend')).toBe('surreal')
  })

  it('mantem ranks validos e protege valores invalidos', () => {
    expect(normalizeAchievementTier('elite')).toBe('elite')
    expect(normalizeAchievementTier('qualquer-coisa')).toBe('bronze')
    expect(normalizeAchievementTier(null)).toBe('bronze')
  })
})
