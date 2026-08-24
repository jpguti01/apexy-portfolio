import { describe, expect, it } from 'vitest'
import { detectTierPromotion } from './promotion'

describe('detectTierPromotion', () => {
  it('retorna null quando permanece no mesmo rank', () => {
    expect(detectTierPromotion(1, 2)).toBeNull()
    expect(detectTierPromotion(7, 10)).toBeNull()
  })

  it('Bronze -> Prata cruza Lv.11', () => {
    const p = detectTierPromotion(10, 11)
    expect(p).not.toBeNull()
    expect(p!.fromTier).toBe('bronze')
    expect(p!.toTier).toBe('prata')
    expect(p!.atLevel).toBe(11)
  })

  it('Prata -> Ouro cruza Lv.17', () => {
    expect(detectTierPromotion(16, 17)?.toTier).toBe('ouro')
  })

  it('Platina -> Diamante cruza Lv.31', () => {
    expect(detectTierPromotion(30, 31)?.toTier).toBe('diamante')
  })

  it('Diamante -> Elite cruza Lv.38', () => {
    expect(detectTierPromotion(37, 38)?.toTier).toBe('elite')
  })

  it('Lenda -> Surreal cruza Lv.50', () => {
    expect(detectTierPromotion(49, 50)?.toTier).toBe('surreal')
  })

  it('detecta salto grande entre multiplos ranks', () => {
    const p = detectTierPromotion(1, 24)
    expect(p).not.toBeNull()
    expect(p!.fromTier).toBe('bronze')
    expect(p!.toTier).toBe('platina')
    expect(p!.atLevel).toBe(24)
  })

  it('nao dispara em regressao', () => {
    expect(detectTierPromotion(11, 10)).toBeNull()
    expect(detectTierPromotion(50, 1)).toBeNull()
  })

  it('newLevel igual ao oldLevel retorna null', () => {
    expect(detectTierPromotion(5, 5)).toBeNull()
    expect(detectTierPromotion(50, 50)).toBeNull()
  })
})
