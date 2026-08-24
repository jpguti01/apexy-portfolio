export type MealSlot = 'cafe' | 'almoco' | 'lanche' | 'jantar' | 'outro'
export type Confidence = 'high' | 'medium' | 'low'
export type ItemOrigin = 'catalog' | 'ai_estimate' | 'manual'

export interface VisionItem {
  name: string
  quantity_g: number
  kcal: number
  protein_g: number
  carb_g: number
  fat_g: number
}

export interface VisionAnalysis {
  items: VisionItem[]
  confidence: Confidence
  meal_slot: MealSlot
}

export interface MatchedItem extends VisionItem {
  content_item_id: string | null
  origin: ItemOrigin
  /** Item livre (saladas, folhas verdes etc) — não conta nos macros do dia. */
  is_ad_libitum?: boolean
}

/** Whitelist de itens que sugerem auto-marcação como "à vontade". */
export const AD_LIBITUM_HINTS = [
  'salada',
  'folhas',
  'folha verde',
  'alface',
  'rúcula',
  'rucula',
  'acelga',
  'agrião',
  'agriao',
  'couve',
  'espinafre',
  'chicória',
  'chicoria',
  'almeirão',
  'almeirao',
  'pepino',
] as const

export function suggestsAdLibitum(name: string): boolean {
  const lower = name.toLowerCase()
  return AD_LIBITUM_HINTS.some((hint) => lower.includes(hint))
}

export interface AnalysisResult {
  items: MatchedItem[]
  totals: { kcal: number; protein_g: number; carb_g: number; fat_g: number }
  confidence: Confidence
  meal_slot: MealSlot
}
