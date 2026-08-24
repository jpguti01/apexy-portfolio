import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { InsightKind } from './types'
import { invalidateCached } from './cache'

/**
 * Mapeia evento → quais insights invalidar.
 *
 * Filosofia: invalidate apenas o que muda materialmente. Greeting depende de
 * tudo (sempre invalida em qualquer mudança). Adherence sempre. Weight só
 * em mudanças de peso. Streak só em mudanças de check-in.
 */
const EVENT_INVALIDATION_MAP: Record<string, InsightKind[]> = {
  checkin_saved: ['greeting', 'adherence', 'streak', 'weight'],
  hydration_updated: ['greeting', 'adherence'],
  meal_logged: ['greeting', 'adherence'],
  workout_completed: ['greeting', 'adherence'],
  weight_logged: ['greeting', 'weight'],
}

export async function invalidateOnEvent(
  supabase: SupabaseClient<Database>,
  patientId: string,
  eventType: keyof typeof EVENT_INVALIDATION_MAP,
  today: string,
): Promise<void> {
  const kinds = EVENT_INVALIDATION_MAP[eventType] ?? []
  if (kinds.length === 0) return
  await invalidateCached(supabase, patientId, kinds, today)
}

export const INVALIDATION_EVENTS = Object.keys(EVENT_INVALIDATION_MAP) as Array<keyof typeof EVENT_INVALIDATION_MAP>
