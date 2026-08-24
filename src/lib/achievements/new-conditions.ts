// src/lib/achievements/new-conditions.ts
import { SupabaseClient } from '@supabase/supabase-js'

export async function xpThreshold(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('patients')
    .select('xp')
    .eq('id', patientId)
    .single()
  return (data?.xp ?? 0) >= value
}

export async function levelThreshold(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('patients')
    .select('level')
    .eq('id', patientId)
    .single()
  return (data?.level ?? 0) >= value
}

export async function bodyCompositionCount(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { count } = await supabase
    .from('body_compositions')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
  return (count ?? 0) >= value
}

export async function onboardingCompleted(
  supabase: SupabaseClient,
  patientId: string,
  _value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('patients')
    .select('onboarding_completed_at')
    .eq('id', patientId)
    .single()
  return data?.onboarding_completed_at != null
}

type SubscriptionTierValue = 'free' | 'pro' | 'master'
const TIER_ORDER: SubscriptionTierValue[] = ['free', 'pro', 'master']

export async function bodyFatDrop(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { data: first } = await supabase
    .from('body_compositions')
    .select('body_fat_pct')
    .eq('patient_id', patientId)
    .not('body_fat_pct', 'is', null)
    .order('recorded_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  const { data: last } = await supabase
    .from('body_compositions')
    .select('body_fat_pct')
    .eq('patient_id', patientId)
    .not('body_fat_pct', 'is', null)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!first?.body_fat_pct || !last?.body_fat_pct) return false
  return (first.body_fat_pct - last.body_fat_pct) >= value
}

export async function appointmentsConfirmed(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { count } = await supabase
    .from('appointments')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('status', 'confirmed')
  return (count ?? 0) >= value
}

export async function subscriptionTier(
  supabase: SupabaseClient,
  patientId: string,
  required: SubscriptionTierValue
): Promise<boolean> {
  const { data } = await supabase
    .from('patients')
    .select('subscription_tier')
    .eq('id', patientId)
    .single()
  const current = (data?.subscription_tier ?? 'free') as SubscriptionTierValue
  return TIER_ORDER.indexOf(current) >= TIER_ORDER.indexOf(required)
}

export async function accountAgeDays(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('patients')
    .select('created_at')
    .eq('id', patientId)
    .single()
  if (!data?.created_at) return false
  const ageMs = Date.now() - new Date(data.created_at).getTime()
  return ageMs / 86400_000 >= value
}

export async function morningCheckin(
  supabase: SupabaseClient,
  patientId: string,
  _value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('daily_checkins')
    .select('created_at')
    .eq('patient_id', patientId)
  if (!data) return false
  return data.some((c: { created_at: string }) => {
    const h = new Date(c.created_at).getUTCHours()
    return h < 8
  })
}

export async function workoutStreak(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('workout_completions')
    .select('completed_at')
    .eq('patient_id', patientId)
    .order('completed_at', { ascending: false })

  if (!data || data.length < value) return false

  const dates = new Set(
    data.map((w: { completed_at: string }) => w.completed_at.split('T')[0])
  )
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  for (let i = 0; i < value; i++) {
    const d = new Date(today)
    d.setUTCDate(d.getUTCDate() - i)
    if (!dates.has(d.toISOString().split('T')[0])) return false
  }
  return true
}

export async function checkinAllWeekdays(
  supabase: SupabaseClient,
  patientId: string,
  _value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('daily_checkins')
    .select('date')
    .eq('patient_id', patientId)
  if (!data) return false
  const byWeek = new Map<string, Set<number>>()
  for (const row of data as { date: string }[]) {
    const d = new Date(row.date + 'T00:00:00Z')
    const dow = d.getUTCDay()
    if (dow === 0 || dow === 6) continue
    const weekKey = getIsoWeekKey(d)
    if (!byWeek.has(weekKey)) byWeek.set(weekKey, new Set())
    byWeek.get(weekKey)!.add(dow)
  }
  for (const set of byWeek.values()) {
    if (set.size === 5) return true
  }
  return false
}

export async function checkinFullWeek(
  supabase: SupabaseClient,
  patientId: string,
  _value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('daily_checkins')
    .select('date')
    .eq('patient_id', patientId)
  if (!data) return false
  const byWeek = new Map<string, Set<number>>()
  for (const row of data as { date: string }[]) {
    const d = new Date(row.date + 'T00:00:00Z')
    const weekKey = getIsoWeekKey(d)
    if (!byWeek.has(weekKey)) byWeek.set(weekKey, new Set())
    byWeek.get(weekKey)!.add(d.getUTCDay())
  }
  for (const set of byWeek.values()) {
    if (set.size === 7) return true
  }
  return false
}

export async function streakWeekendWeeks(
  supabase: SupabaseClient,
  patientId: string,
  value: number
): Promise<boolean> {
  const { data } = await supabase
    .from('daily_checkins')
    .select('date')
    .eq('patient_id', patientId)
  if (!data) return false
  const saturdays = new Set<string>()
  const sundays = new Set<string>()
  for (const row of data as { date: string }[]) {
    const d = new Date(row.date + 'T00:00:00Z')
    const key = getIsoWeekKey(d)
    if (d.getUTCDay() === 6) saturdays.add(key)
    if (d.getUTCDay() === 0) sundays.add(key)
  }
  const completeWeeks = [...saturdays].filter((k) => sundays.has(k)).sort()
  if (completeWeeks.length < value) return false
  let run = 1
  for (let i = 1; i < completeWeeks.length; i++) {
    const a = completeWeeks[i - 1]
    const b = completeWeeks[i]
    if (nextWeekKey(a) === b) {
      run++
      if (run >= value) return true
    } else {
      run = 1
    }
  }
  return run >= value
}

// ---- Fase 3 handlers ----

/**
 * postSaveCount — conta saves (kind='save') em content_interactions.
 * content_interactions usa user_id (auth), não patient_id.
 * Resolve: patient → profile_id → user_id.
 */
export async function postSaveCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle()
  if (!patient?.profile_id) return false

  const { data: profile } = await supabase
    .from('profiles')
    .select('user_id')
    .eq('id', patient.profile_id)
    .maybeSingle()
  if (!profile?.user_id) return false

  const { count } = await supabase
    .from('content_interactions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', profile.user_id)
    .eq('kind', 'save')
  return (count ?? 0) >= target
}

/**
 * commentCount — conta comentários em content_comments.
 * content_comments usa profile_id (não patient_id).
 * Resolve: patient → profile_id.
 */
export async function commentCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle()
  if (!patient?.profile_id) return false

  const { count } = await supabase
    .from('content_comments')
    .select('*', { count: 'exact', head: true })
    .eq('profile_id', patient.profile_id)
  return (count ?? 0) >= target
}

/**
 * followCreatorCount — conta follows em creator_follows.
 * Usa follower_profile_id (não patient_id).
 * Resolve: patient → profile_id.
 */
export async function followCreatorCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle()
  if (!patient?.profile_id) return false

  const { count } = await supabase
    .from('creator_follows')
    .select('*', { count: 'exact', head: true })
    .eq('follower_profile_id', patient.profile_id)
  return (count ?? 0) >= target
}

/**
 * apexMessageCount — conta mensagens enviadas pelo user em chat_histories.
 * Filtra role='user' para contar apenas mensagens do paciente.
 */
export async function apexMessageCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { count } = await supabase
    .from('chat_histories')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('role', 'user')
  return (count ?? 0) >= target
}

/**
 * apexLateNight — detecta mensagem enviada entre 2h-5h UTC (madrugada).
 */
export async function apexLateNight(
  supabase: SupabaseClient,
  patientId: string,
  _value: number,
): Promise<boolean> {
  const { data } = await supabase
    .from('chat_histories')
    .select('created_at')
    .eq('patient_id', patientId)
    .eq('role', 'user')
    .limit(50)
  return (data ?? []).some((row: { created_at: string }) => {
    const hour = new Date(row.created_at).getUTCHours()
    return hour >= 2 && hour < 5
  })
}

/**
 * wearableSynced — verifica se patient tem junction_user_id (wearable conectado).
 */
export async function wearableSynced(
  supabase: SupabaseClient,
  patientId: string,
  _value: number,
): Promise<boolean> {
  const { data } = await supabase
    .from('patients')
    .select('junction_user_id')
    .eq('id', patientId)
    .maybeSingle()
  return data?.junction_user_id != null
}

/**
 * wearableStepsStreak — verifica sequência recente de dias com passos suficientes.
 */
type VitalCheckinRow = {
  date?: string | null
  steps?: number | null
  sleep_hours?: number | null
  sleep_score?: number | null
}

function utcDayKey(daysAgo: number): string {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() - daysAgo)
  return d.toISOString().slice(0, 10)
}

function checkRecentDailyStreak(
  rows: VitalCheckinRow[],
  target: number,
  predicate: (row: VitalCheckinRow) => boolean,
): boolean {
  if (target <= 0) return true

  const passedDates = new Set<string>()
  for (const row of rows) {
    const key = row.date?.slice(0, 10)
    if (key && predicate(row)) passedDates.add(key)
  }

  for (const startOffset of [0, 1]) {
    let ok = true
    for (let i = 0; i < target; i += 1) {
      if (!passedDates.has(utcDayKey(startOffset + i))) {
        ok = false
        break
      }
    }
    if (ok) return true
  }

  return false
}

export async function wearableStepsStreak(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('daily_checkins')
      .select('date, steps')
      .eq('patient_id', patientId)
      .order('date', { ascending: false })
      .limit(Math.max(30, target + 7))

    if (error) return false
    return checkRecentDailyStreak(
      (data as VitalCheckinRow[] | null) ?? [],
      target,
      (row) => (row.steps ?? 0) >= 8000,
    )
  } catch {
    return false
  }
}

/**
 * wearableSleepStreak — verifica sequência recente de noites com sono adequado.
 */
export async function wearableSleepStreak(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('daily_checkins')
      .select('date, sleep_hours, sleep_score')
      .eq('patient_id', patientId)
      .order('date', { ascending: false })
      .limit(Math.max(30, target + 7))

    if (error) return false
    return checkRecentDailyStreak(
      (data as VitalCheckinRow[] | null) ?? [],
      target,
      (row) => (row.sleep_hours ?? 0) >= 7 || (row.sleep_score ?? 0) >= 75,
    )
  } catch {
    return false
  }
}

/**
 * labExamCount — conta exames de lab do paciente em lab_exams.
 */
export async function labExamCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { count } = await supabase
    .from('lab_exams')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
  return (count ?? 0) >= target
}

/**
 * tokensSpentCount — conta transações de gasto de tokens (delta < 0) em token_transactions.
 * Coluna é `delta` (não `amount`).
 */
export async function tokensSpentCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { count } = await supabase
    .from('token_transactions')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .lt('delta', 0)
  return (count ?? 0) >= target
}

/**
 * tokensGrandprize — verifica marcos resgatados pelo paciente.
 */
export async function tokensGrandprize(
  supabase: SupabaseClient,
  patientId: string,
  value: number,
): Promise<boolean> {
  try {
    const { count, error } = await supabase
      .from('milestone_claims')
      .select('*', { count: 'exact', head: true })
      .eq('patient_id', patientId)
    if (error) return false
    return (count ?? 0) >= value
  } catch {
    return false
  }
}

/**
 * bookingCount — conta consultas confirmadas do paciente em appointments.
 */
export async function bookingCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { count } = await supabase
    .from('appointments')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('status', 'confirmed')
  return (count ?? 0) >= target
}

/**
 * bookingReviewCount — conta avaliações submetidas pelo paciente em doctor_reviews.
 */
export async function bookingReviewCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { count } = await supabase
    .from('doctor_reviews')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
  return (count ?? 0) >= target
}

/**
 * pwaInstalled — verifica se o perfil do paciente registrou instalação do PWA.
 */
export async function pwaInstalled(
  supabase: SupabaseClient,
  patientId: string,
  _value: number,
): Promise<boolean> {
  try {
    const { data: patient, error: patientError } = await supabase
      .from('patients')
      .select('profile_id')
      .eq('id', patientId)
      .maybeSingle()
    if (patientError) return false

    const profileId = (patient as { profile_id?: string | null } | null)?.profile_id
    if (!profileId) return false

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('pwa_installed_at')
      .eq('id', profileId)
      .maybeSingle()
    if (profileError) return false

    return Boolean((profile as { pwa_installed_at?: string | null } | null)?.pwa_installed_at)
  } catch {
    return false
  }
}

/**
 * whatsappInviteSent — conta convites enviados via referrals.
 * referrals não tem coluna `source` — conta todos os referrals do patient.
 */
export async function whatsappInviteSent(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { count } = await supabase
    .from('referrals')
    .select('*', { count: 'exact', head: true })
    .eq('referrer_id', patientId)
  return (count ?? 0) >= target
}

/**
 * postPublishedCount — resolve patient → profile_id e conta publicações do creator.
 */
export async function postPublishedCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  if (typeof supabase.from !== 'function') return false

  const { data: patient, error: patientError } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle()
  if (patientError) return false

  const profileId = (patient as { profile_id?: string | null } | null)?.profile_id
  if (!profileId) return false

  const { count, error } = await supabase
    .from('content_items')
    .select('*', { count: 'exact', head: true })
    .eq('creator_id', profileId)
    .eq('status', 'published')
  if (error) return false
  return (count ?? 0) >= target
}

/**
 * tutorialWatchedCount — conta tutoriais Apex Academy completados pelo paciente.
 * Completion = tutorial_views.completed_at NOT NULL (≥80% assistido).
 */
export async function tutorialWatchedCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle()
  const profileId = (patient as { profile_id?: string } | null)?.profile_id
  if (!profileId) return false
  const { count } = await supabase
    .from('tutorial_views')
    .select('*', { count: 'exact', head: true })
    .eq('user_profile_id', profileId)
    .not('completed_at', 'is', null)
  return (count ?? 0) >= target
}

/**
 * voiceCommandCount — conta comandos de voz registrados pelo paciente.
 * Soma: food_logs.source='voice' + daily_checkins.source='voice' +
 * food_log_items where parent food_log.source='voice'. Heurística leve:
 * só conta food_logs e daily_checkins (suficiente pra achievement).
 */
export async function voiceCommandCount(
  supabase: SupabaseClient,
  patientId: string,
  target: number,
): Promise<boolean> {
  const { count: foodCount } = await supabase
    .from('food_logs')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('source', 'voice')
  const { count: checkinCount } = await supabase
    .from('daily_checkins')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('source', 'voice')
  return ((foodCount ?? 0) + (checkinCount ?? 0)) >= target
}

/**
 * tutorialFromDoctorWatched — paciente assistiu pelo menos 1 tutorial criado
 * pelo seu próprio nutricionista/médico (assigned_doctor_id).
 * `target` ignorado (semântica binária).
 */
export async function tutorialFromDoctorWatched(
  supabase: SupabaseClient,
  patientId: string,
  _target: number,
): Promise<boolean> {
  const { data: patient } = await supabase
    .from('patients')
    .select('profile_id, assigned_doctor_id')
    .eq('id', patientId)
    .maybeSingle()
  const row = patient as { profile_id?: string; assigned_doctor_id?: string | null } | null
  if (!row?.profile_id || !row?.assigned_doctor_id) return false

  const { data: views } = await supabase
    .from('tutorial_views')
    .select('tutorial_id')
    .eq('user_profile_id', row.profile_id)
    .not('completed_at', 'is', null)
  const watched = (views as { tutorial_id: string }[] | null) ?? []
  if (watched.length === 0) return false

  const ids = watched.map((v) => v.tutorial_id)
  const { data: hits } = await supabase
    .from('tutorials')
    .select('id')
    .in('id', ids)
    .eq('doctor_id', row.assigned_doctor_id)
    .limit(1)
  return ((hits as unknown[] | null)?.length ?? 0) > 0
}

function getIsoWeekKey(d: Date): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400_000) + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

function nextWeekKey(key: string): string {
  const [year, weekStr] = key.split('-W')
  const week = parseInt(weekStr, 10)
  if (week >= 52) return `${parseInt(year, 10) + 1}-W01`
  return `${year}-W${String(week + 1).padStart(2, '0')}`
}
