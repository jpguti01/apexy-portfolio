import { describe, expect, it } from 'vitest'
import {
  computeLevelFromXp,
  getXpToReachLevel,
  getXpForNextLevel,
  getXpProgressInLevel,
} from './level'

describe('computeLevelFromXp', () => {
  it('paciente sem XP é Lv.1', () => {
    expect(computeLevelFromXp(0)).toBe(1)
  })

  it('100 XP exatos sobem pra Lv.2', () => {
    expect(computeLevelFromXp(100)).toBe(2)
  })

  it('99 XP ainda é Lv.1', () => {
    expect(computeLevelFromXp(99)).toBe(1)
  })

  it('215 XP = Lv.3 (100+115 cumulativo)', () => {
    expect(computeLevelFromXp(215)).toBe(3)
  })

  it('soft-cap em Lv.50: XP absurdo não passa de 50', () => {
    expect(computeLevelFromXp(99_999_999)).toBe(50)
    expect(computeLevelFromXp(Number.MAX_SAFE_INTEGER)).toBe(50)
  })

  it('idempotência: rodar 2x dá o mesmo resultado', () => {
    for (const xp of [0, 100, 12345, 50000, 1_000_000]) {
      expect(computeLevelFromXp(xp)).toBe(computeLevelFromXp(xp))
    }
  })

  it('monotônico: mais XP nunca diminui level', () => {
    let prevLevel = 1
    for (let xp = 0; xp <= 100_000; xp += 137) {
      const lv = computeLevelFromXp(xp)
      expect(lv).toBeGreaterThanOrEqual(prevLevel)
      prevLevel = lv
    }
  })
})

describe('getXpToReachLevel', () => {
  it('Lv.1 = 0 XP cumulativo', () => {
    expect(getXpToReachLevel(1)).toBe(0)
  })

  it('Lv.2 = 100 XP cumulativo (custo base)', () => {
    expect(getXpToReachLevel(2)).toBe(100)
  })

  it('Lv.3 = 215 XP cumulativo (100 + round(115))', () => {
    expect(getXpToReachLevel(3)).toBe(215)
  })

  it('niveis fora do range [1..50] retornam 0 ou cap', () => {
    expect(getXpToReachLevel(0)).toBe(0)
    expect(getXpToReachLevel(99)).toBe(getXpToReachLevel(50))
  })

  it('coerência com computeLevelFromXp (round-trip)', () => {
    for (let lv = 2; lv <= 50; lv++) {
      const floor = getXpToReachLevel(lv)
      expect(computeLevelFromXp(floor)).toBe(lv)
      expect(computeLevelFromXp(floor - 1)).toBe(lv - 1)
    }
  })
})

describe('getXpForNextLevel', () => {
  it('Lv.1 → custo de subir = 100', () => {
    expect(getXpForNextLevel(1)).toBe(100)
  })

  it('Lv.2 → custo de subir = 115 (round(100 * 1.15))', () => {
    expect(getXpForNextLevel(2)).toBe(115)
  })

  it('Lv.50 (cap): retorna 0 (não há próximo)', () => {
    expect(getXpForNextLevel(50)).toBe(0)
  })

  it('coerência: piso(Lv+1) - piso(Lv) === custo(Lv)', () => {
    for (let lv = 1; lv < 50; lv++) {
      expect(getXpForNextLevel(lv)).toBe(getXpToReachLevel(lv + 1) - getXpToReachLevel(lv))
    }
  })
})

describe('getXpProgressInLevel', () => {
  it('paciente exatamente no início do Lv.2: 0 progress', () => {
    const lv2Floor = getXpToReachLevel(2) // 100
    const r = getXpProgressInLevel(lv2Floor)
    expect(r.currentLevel).toBe(2)
    expect(r.xpInLevel).toBe(0)
    expect(r.xpForNextLevel).toBe(115)
    expect(r.progress).toBe(0)
  })

  it('paciente meio caminho dentro do Lv.2', () => {
    const r = getXpProgressInLevel(157) // 100 piso + 57 progress
    expect(r.currentLevel).toBe(2)
    expect(r.xpInLevel).toBe(57)
    expect(r.xpForNextLevel).toBe(115)
    expect(r.progress).toBeCloseTo(57 / 115, 5)
  })

  it('paciente no cap Lv.50: progress=1, xpForNextLevel=0', () => {
    const lv50Floor = getXpToReachLevel(50)
    const r = getXpProgressInLevel(lv50Floor + 100)
    expect(r.currentLevel).toBe(50)
    expect(r.xpForNextLevel).toBe(0)
    expect(r.progress).toBe(1)
  })
})
