import { describe, it, expect } from 'vitest'
import { matchVisionItems, scaleNutrition } from './content-matcher'
import type { VisionItem } from './types'

describe('scaleNutrition', () => {
  it('scales values proportionally to quantity_g vs reference grams', () => {
    const result = scaleNutrition(
      { kcal: 200, protein_g: 10, carb_g: 30, fat_g: 4 },
      100,
      150,
    )
    expect(result.kcal).toBeCloseTo(300, 1)
    expect(result.protein_g).toBeCloseTo(15, 1)
    expect(result.carb_g).toBeCloseTo(45, 1)
    expect(result.fat_g).toBeCloseTo(6, 1)
  })

  it('handles zero reference gracefully (no scaling)', () => {
    const result = scaleNutrition(
      { kcal: 100, protein_g: 5, carb_g: 10, fat_g: 2 },
      0,
      50,
    )
    expect(result.kcal).toBe(100)
  })
})

describe('matchVisionItems', () => {
  it('returns ai_estimate origin when matcher returns no rows', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          textSearch: () => ({
            limit: () => Promise.resolve({ data: [], error: null }),
          }),
        }),
      }),
    } as unknown as Parameters<typeof matchVisionItems>[0]

    const items: VisionItem[] = [
      {
        name: 'algo desconhecido',
        quantity_g: 100,
        kcal: 200,
        protein_g: 5,
        carb_g: 30,
        fat_g: 5,
      },
    ]
    const result = await matchVisionItems(fakeSupabase, items)
    expect(result[0].origin).toBe('ai_estimate')
    expect(result[0].content_item_id).toBeNull()
    expect(result[0].kcal).toBe(200)
  })

  it('uses catalog data when single high-score match exists', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          textSearch: () => ({
            limit: () =>
              Promise.resolve({
                data: [
                  {
                    id: 'cid-1',
                    title: 'Arroz branco cozido',
                    content_recipe_details: {
                      servings: 1,
                      kcal: 130,
                      protein_g: 2.7,
                      carb_g: 28,
                      fat_g: 0.3,
                    },
                  },
                ],
                error: null,
              }),
          }),
        }),
      }),
    } as unknown as Parameters<typeof matchVisionItems>[0]

    const items: VisionItem[] = [
      {
        name: 'Arroz',
        quantity_g: 200,
        kcal: 999,
        protein_g: 999,
        carb_g: 999,
        fat_g: 999,
      },
    ]
    const result = await matchVisionItems(fakeSupabase, items)
    expect(result[0].origin).toBe('catalog')
    expect(result[0].content_item_id).toBe('cid-1')
    // 200g * (130 kcal / 100g) = 260
    expect(result[0].kcal).toBeCloseTo(260, 0)
  })

  it('falls back to ai_estimate when multiple matches (ambiguous)', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          textSearch: () => ({
            limit: () =>
              Promise.resolve({
                data: [
                  { id: 'a', title: 'Arroz branco', content_recipe_details: { servings: 1, kcal: 130, protein_g: 2.7, carb_g: 28, fat_g: 0.3 } },
                  { id: 'b', title: 'Arroz integral', content_recipe_details: { servings: 1, kcal: 110, protein_g: 2.5, carb_g: 22, fat_g: 0.9 } },
                ],
                error: null,
              }),
          }),
        }),
      }),
    } as unknown as Parameters<typeof matchVisionItems>[0]

    const items: VisionItem[] = [
      { name: 'Arroz', quantity_g: 100, kcal: 150, protein_g: 3, carb_g: 30, fat_g: 1 },
    ]
    const result = await matchVisionItems(fakeSupabase, items)
    expect(result[0].origin).toBe('ai_estimate')
    expect(result[0].kcal).toBe(150)
  })
})
