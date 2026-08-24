import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { InsightKind, InsightContextInput } from './types'
import { getCached, setCached } from './cache'
import { generateInsight, getFallback } from './generator'

/**
 * Determina sectors pendentes (pra prompt de adherence).
 * Considera "completo" se >= 80% (margem pra arredondamento).
 */
export function resolveSectorsPending(sectors: { checkin: number; water: number; training: number; meal: number }): string[] {
  const pending: string[] = []
  if (sectors.checkin < 0.8) pending.push('check-in')
  if (sectors.water < 0.8) pending.push('hidratação')
  if (sectors.training < 0.8) pending.push('treino')
  if (sectors.meal < 0.8) pending.push('refeição')
  return pending
}

const ALL_KINDS: InsightKind[] = ['greeting', 'weight', 'adherence', 'streak']

/**
 * Lê todos os insights do cache OU gera os faltantes em paralelo.
 * Resultado: Record<InsightKind, string | null>.
 *
 * Falha silenciosa por kind — se Claude rejeitar, fallback (pra greeting) ou null (outros).
 * UI lida com null escondendo o insight elegantemente.
 */
export async function getOrGenerateInsights(
  supabase: SupabaseClient<Database>,
  patientId: string,
  ctx: InsightContextInput,
): Promise<Record<InsightKind, string | null>> {
  const cachedEntries = await Promise.all(
    ALL_KINDS.map(async (kind) => [kind, await getCached(supabase, patientId, kind, ctx.today)] as const),
  )

  const missing = cachedEntries.filter(([, content]) => content === null).map(([kind]) => kind)

  const generatedEntries = await Promise.all(
    missing.map(async (kind) => {
      const generated = await generateInsight(kind, ctx)
      const final = generated ?? getFallback(kind, ctx)
      if (final) {
        try {
          await setCached(supabase, patientId, kind, ctx.today, final)
        } catch (e) {
          console.error('[apex-insights] setCached failed', e)
        }
      }
      return [kind, final] as const
    }),
  )

  const result: Record<InsightKind, string | null> = {
    greeting: null,
    weight: null,
    adherence: null,
    streak: null,
  }

  for (const [kind, content] of cachedEntries) {
    if (content !== null) result[kind] = content
  }
  for (const [kind, content] of generatedEntries) {
    result[kind] = content
  }

  return result
}
