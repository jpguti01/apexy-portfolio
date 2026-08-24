import type { SupabaseClient } from '@supabase/supabase-js'
import type { VisionItem, MatchedItem } from './types'

interface NutritionPer100g {
  kcal: number
  protein_g: number
  carb_g: number
  fat_g: number
}

/** Escala valores nutricionais de uma porção de referência (em gramas) para a
 *  quantidade real consumida. Se referência for 0, retorna valores originais. */
export function scaleNutrition(
  reference: NutritionPer100g,
  referenceGrams: number,
  actualGrams: number,
): NutritionPer100g {
  if (referenceGrams <= 0) return reference
  const factor = actualGrams / referenceGrams
  return {
    kcal: round1(reference.kcal * factor),
    protein_g: round1(reference.protein_g * factor),
    carb_g: round1(reference.carb_g * factor),
    fat_g: round1(reference.fat_g * factor),
  }
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

type RecipeDetail = {
  servings: number
  kcal: number | null
  protein_g: number | null
  carb_g: number | null
  fat_g: number | null
}

function normalizeDetail(
  d: RecipeDetail | RecipeDetail[] | null,
): RecipeDetail | null {
  if (!d) return null
  if (Array.isArray(d)) return d[0] ?? null
  return d
}

/** Tenta cruzar cada item retornado pela Vision com algo do catálogo
 *  (`content_items` kind=recipe). Match por full-text search no título.
 *  Quando acha catálogo: usa macros do `content_recipe_details` (assumindo
 *  porção de referência de 100g — convenção da plataforma) e escala pra
 *  quantidade real. Quando não acha: usa estimativa da Vision direto. */
export async function matchVisionItems(
  supabase: SupabaseClient,
  items: VisionItem[],
): Promise<MatchedItem[]> {
  const out: MatchedItem[] = []

  for (const item of items) {
    const { data } = await supabase
      .from('content_items')
      .select('id, title, content_recipe_details(servings, kcal, protein_g, carb_g, fat_g)')
      .textSearch('title', item.name, { config: 'portuguese' })
      .limit(3)

    const rows = ((data ?? []) as unknown) as Array<{
      id: string
      title: string
      content_recipe_details:
        | {
            servings: number
            kcal: number | null
            protein_g: number | null
            carb_g: number | null
            fat_g: number | null
          }
        | Array<{
            servings: number
            kcal: number | null
            protein_g: number | null
            carb_g: number | null
            fat_g: number | null
          }>
        | null
    }>

    const firstDetail = rows.length === 1 ? normalizeDetail(rows[0].content_recipe_details) : null

    if (rows.length === 1 && firstDetail && firstDetail.kcal != null) {
      const cd = firstDetail
      const scaled = scaleNutrition(
        {
          kcal: cd.kcal ?? 0,
          protein_g: cd.protein_g ?? 0,
          carb_g: cd.carb_g ?? 0,
          fat_g: cd.fat_g ?? 0,
        },
        100,
        item.quantity_g,
      )
      out.push({
        ...item,
        ...scaled,
        content_item_id: rows[0].id,
        origin: 'catalog',
      })
    } else {
      out.push({
        ...item,
        content_item_id: null,
        origin: 'ai_estimate',
      })
    }
  }

  return out
}
