import type { SupabaseClient } from '@supabase/supabase-js'

export type ActivityKind = 'checkin' | 'workout' | 'meal' | 'hydration' | 'achievement'

export interface RecentActivity {
  id: string
  kind: ActivityKind
  title: string
  description?: string
  timestamp: string
}

const MEAL_LABEL: Record<string, string> = {
  cafe_da_manha: 'Café da manhã',
  lanche_manha: 'Lanche da manhã',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche da tarde',
  jantar: 'Jantar',
  ceia: 'Ceia',
  pre_treino: 'Pré-treino',
  pos_treino: 'Pós-treino',
}

function formatMood(mood: number | null): string {
  if (mood == null) return ''
  const map: Record<number, string> = { 5: 'BOM', 4: 'OK', 3: 'OK', 2: 'BAIXO', 1: 'BAIXO' }
  return map[mood] ?? ''
}

export async function getRecentActivity(
  sb: SupabaseClient,
  patientId: string,
  limit = 8,
): Promise<RecentActivity[]> {
  const sinceIso = new Date(Date.now() - 7 * 24 * 3600_000).toISOString()
  const sinceDate = sinceIso.slice(0, 10)

  const [checkinsRes, mealsRes, workoutsRes, achievementsRes] = await Promise.all([
    sb
      .from('daily_checkins')
      .select('id, date, weight_kg, water_ml, mood, sleep_hours, created_at')
      .eq('patient_id', patientId)
      .gte('date', sinceDate)
      .order('date', { ascending: false })
      .limit(7),
    sb
      .from('meal_completions')
      .select('id, created_at, plan_meal_id, nutrition_plan_meals(meal_type, time)')
      .eq('patient_id', patientId)
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(limit),
    sb
      .from('workout_completions')
      .select('id, completed_at, title, duration_min')
      .eq('patient_id', patientId)
      .gte('completed_at', sinceIso)
      .order('completed_at', { ascending: false })
      .limit(limit),
    sb
      .from('user_achievements')
      .select('id, unlocked_at, achievements(title, tier)')
      .eq('patient_id', patientId)
      .gte('unlocked_at', sinceIso)
      .order('unlocked_at', { ascending: false })
      .limit(limit),
  ])

  const items: RecentActivity[] = []

  for (const c of checkinsRes.data ?? []) {
    const ts = c.created_at ?? `${c.date}T12:00:00Z`
    if (c.weight_kg != null || c.mood != null || c.sleep_hours != null) {
      const parts: string[] = []
      if (c.weight_kg != null) parts.push(`${c.weight_kg}kg`)
      if (c.sleep_hours != null) parts.push(`${c.sleep_hours}h sono`)
      const moodLabel = formatMood(c.mood)
      if (moodLabel) parts.push(moodLabel)
      items.push({
        id: `checkin-${c.id}`,
        kind: 'checkin',
        title: 'Check-in registrado',
        description: parts.join(' · ') || undefined,
        timestamp: ts,
      })
    }
    if (c.water_ml && c.water_ml >= 3000) {
      items.push({
        id: `hydration-${c.id}`,
        kind: 'hydration',
        title: 'Meta de água batida',
        description: `${(c.water_ml / 1000).toFixed(1)}L consumidos`,
        timestamp: ts,
      })
    }
  }

  for (const m of mealsRes.data ?? []) {
    const meal = Array.isArray(m.nutrition_plan_meals) ? m.nutrition_plan_meals[0] : m.nutrition_plan_meals
    const label = MEAL_LABEL[meal?.meal_type ?? ''] ?? 'Refeição'
    items.push({
      id: `meal-${m.id}`,
      kind: 'meal',
      title: `${label} concluída`,
      description: meal?.time ? `Às ${meal.time.slice(0, 5)}` : undefined,
      timestamp: m.created_at,
    })
  }

  for (const w of workoutsRes.data ?? []) {
    const dur = w.duration_min ? ` · ${w.duration_min}min` : ''
    items.push({
      id: `workout-${w.id}`,
      kind: 'workout',
      title: 'Treino concluído',
      description: `${w.title}${dur}`,
      timestamp: w.completed_at,
    })
  }

  for (const a of achievementsRes.data ?? []) {
    const ach = Array.isArray(a.achievements) ? a.achievements[0] : a.achievements
    if (!ach) continue
    items.push({
      id: `ach-${a.id}`,
      kind: 'achievement',
      title: 'Conquista desbloqueada',
      description: ach.title,
      timestamp: a.unlocked_at,
    })
  }

  return items
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit)
}
