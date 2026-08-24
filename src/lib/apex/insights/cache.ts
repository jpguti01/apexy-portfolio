import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { InsightKind } from './types'

type CacheRow = Database['public']['Tables']['apex_daily_insights']['Row']

/**
 * Cache row está velho se: foi invalidado OU é de outro dia.
 */
export function isCacheStale(row: CacheRow, today: string): boolean {
  if (row.invalidated_at !== null) return true
  if (row.valid_for_date !== today) return true
  return false
}

export async function getCached(
  supabase: SupabaseClient<Database>,
  patientId: string,
  kind: InsightKind,
  today: string,
): Promise<string | null> {
  const { data } = await supabase
    .from('apex_daily_insights')
    .select('id, patient_id, kind, content, generated_at, valid_for_date, invalidated_at')
    .eq('patient_id', patientId)
    .eq('kind', kind)
    .eq('valid_for_date', today)
    .maybeSingle()

  if (!data) return null
  if (isCacheStale(data, today)) return null
  return data.content
}

export async function setCached(
  supabase: SupabaseClient<Database>,
  patientId: string,
  kind: InsightKind,
  today: string,
  content: string,
): Promise<void> {
  await supabase
    .from('apex_daily_insights')
    .upsert(
      {
        patient_id: patientId,
        kind,
        valid_for_date: today,
        content,
        generated_at: new Date().toISOString(),
        invalidated_at: null,
      },
      { onConflict: 'patient_id,kind,valid_for_date' },
    )
}

export async function invalidateCached(
  supabase: SupabaseClient<Database>,
  patientId: string,
  kinds: InsightKind[],
  today: string,
): Promise<void> {
  if (kinds.length === 0) return
  await supabase
    .from('apex_daily_insights')
    .update({ invalidated_at: new Date().toISOString() })
    .eq('patient_id', patientId)
    .eq('valid_for_date', today)
    .in('kind', kinds)
}
