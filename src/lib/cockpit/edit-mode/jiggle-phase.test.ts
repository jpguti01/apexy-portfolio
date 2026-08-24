import { describe, it, expect } from 'vitest'
import { hashString, phaseFromId, jiggleDelay, jiggleAmplitude } from './jiggle-phase'

describe('hashString', () => {
  it('é determinístico (mesma string → mesmo hash)', () => {
    expect(hashString('specimen')).toBe(hashString('specimen'))
    expect(hashString('welcome')).toBe(hashString('welcome'))
  })

  it('strings diferentes geram hashes diferentes', () => {
    expect(hashString('specimen')).not.toBe(hashString('welcome'))
    expect(hashString('streak')).not.toBe(hashString('hydration_quick'))
  })

  it('não usa Math.random — SSR-safe', () => {
    // chamadas repetidas em loop devolvem sempre o mesmo valor
    const samples = Array.from({ length: 50 }, () => hashString('apex_briefing'))
    const unique = new Set(samples)
    expect(unique.size).toBe(1)
  })
})

describe('phaseFromId', () => {
  it('retorna número em [0, 1)', () => {
    const ids = ['specimen', 'welcome', 'streak', 'hydration_quick', 'next_appointment',
      'apex_briefing', 'adherence_quick', 'specialist', 'reminders', 'vitals']
    for (const id of ids) {
      const p = phaseFromId(id)
      expect(p).toBeGreaterThanOrEqual(0)
      expect(p).toBeLessThan(1)
    }
  })

  it('distribui razoavelmente — 11 ids cobrem múltiplos quartis', () => {
    const ids = ['specimen', 'welcome', 'streak', 'hydration_quick', 'next_appointment',
      'apex_briefing', 'adherence_quick', 'specialist', 'reminders', 'vitals', 'quest']
    const phases = ids.map(phaseFromId)
    const quartis = [0, 0, 0, 0]
    for (const p of phases) {
      quartis[Math.min(3, Math.floor(p * 4))]++
    }
    const nonZeroQuartiles = quartis.filter((c) => c > 0).length
    expect(nonZeroQuartiles).toBeGreaterThanOrEqual(2)
  })
})

describe('jiggleDelay', () => {
  it('respeita o teto max', () => {
    expect(jiggleDelay('specimen', 0.3)).toBeLessThan(0.3)
    expect(jiggleDelay('welcome', 1.0)).toBeLessThan(1.0)
  })

  it('é determinístico por id', () => {
    expect(jiggleDelay('streak')).toBe(jiggleDelay('streak'))
  })
})

describe('jiggleAmplitude', () => {
  it('fica entre 1.0 e 1.4 graus', () => {
    const ids = ['specimen', 'welcome', 'streak', 'hydration_quick']
    for (const id of ids) {
      const a = jiggleAmplitude(id)
      expect(a).toBeGreaterThanOrEqual(1.0)
      expect(a).toBeLessThanOrEqual(1.4)
    }
  })
})
