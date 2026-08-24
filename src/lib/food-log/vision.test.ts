import { describe, it, expect } from 'vitest'
import { parseVisionResponse, buildVisionPrompt } from './vision'

describe('parseVisionResponse', () => {
  it('parses raw JSON', () => {
    const raw = JSON.stringify({
      items: [
        { name: 'Arroz', quantity_g: 100, kcal: 130, protein_g: 2.7, carb_g: 28, fat_g: 0.3 },
      ],
      confidence: 'high',
      meal_slot: 'almoco',
    })
    const result = parseVisionResponse(raw)
    expect(result.items).toHaveLength(1)
    expect(result.items[0].name).toBe('Arroz')
    expect(result.confidence).toBe('high')
    expect(result.meal_slot).toBe('almoco')
  })

  it('strips markdown ```json fences', () => {
    const raw =
      '```json\n' +
      JSON.stringify({ items: [], confidence: 'low', meal_slot: 'outro' }) +
      '\n```'
    const result = parseVisionResponse(raw)
    expect(result.items).toEqual([])
    expect(result.confidence).toBe('low')
  })

  it('strips bare ``` fences', () => {
    const raw =
      '```\n' + JSON.stringify({ items: [], confidence: 'medium', meal_slot: 'cafe' }) + '\n```'
    const result = parseVisionResponse(raw)
    expect(result.confidence).toBe('medium')
    expect(result.meal_slot).toBe('cafe')
  })

  it('throws on invalid JSON', () => {
    expect(() => parseVisionResponse('not json')).toThrow(/parsear/i)
  })

  it('coerces missing fields to safe defaults (0)', () => {
    const raw = JSON.stringify({
      items: [{ name: 'X', quantity_g: 50 }],
      confidence: 'medium',
      meal_slot: 'outro',
    })
    const result = parseVisionResponse(raw)
    expect(result.items[0].kcal).toBe(0)
    expect(result.items[0].protein_g).toBe(0)
    expect(result.items[0].carb_g).toBe(0)
    expect(result.items[0].fat_g).toBe(0)
  })

  it('clamps confidence to allowed set', () => {
    const raw = JSON.stringify({ items: [], confidence: 'super-high', meal_slot: 'outro' })
    const result = parseVisionResponse(raw)
    expect(result.confidence).toBe('low')
  })

  it('clamps meal_slot to allowed set', () => {
    const raw = JSON.stringify({ items: [], confidence: 'low', meal_slot: 'brunch' })
    const result = parseVisionResponse(raw)
    expect(result.meal_slot).toBe('outro')
  })
})

describe('buildVisionPrompt', () => {
  it('contains pt-br instruction', () => {
    expect(buildVisionPrompt().toLowerCase()).toContain('português')
  })

  it('mentions JSON format', () => {
    expect(buildVisionPrompt()).toMatch(/JSON/i)
  })
})
