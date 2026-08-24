'use server'

import { createClient } from '@/lib/supabase/server'
import type { Achievement, UnlockedAchievement, AchievementCategory } from '@/types/achievements'
import { checkAchievements } from './check'

export async function checkAndReturnAchievements(
  patientId: string,
  categories: AchievementCategory[]
): Promise<Achievement[]> {
  const supabase = await createClient()
  return checkAchievements(supabase, patientId, categories)
}

export async function getAllAchievements(args: {
  profileId: string
  patientId: string | null
}): Promise<{
  achievements: Achievement[]
  unlocked: UnlockedAchievement[]
  xp: number
  level: number
  referralCode: string
  referralCount: number
}> {
  const supabase = await createClient()
  const { profileId, patientId } = args

  const orFilter = patientId
    ? `patient_id.eq.${patientId},profile_id.eq.${profileId}`
    : `profile_id.eq.${profileId}`

  const [
    { data: achievements },
    { data: userAchievements },
    { data: patient },
    { data: creator },
    { count: referralCount },
  ] = await Promise.all([
    supabase
      .from('achievements')
      .select('*')
      .order('sort_order'),
    supabase
      .from('user_achievements')
      .select('*, achievement:achievements(*)')
      .or(orFilter),
    patientId
      ? supabase
          .from('patients')
          .select('xp, level, referral_code')
          .eq('id', patientId)
          .maybeSingle()
      : Promise.resolve({ data: null as null | { xp: number; level: number; referral_code: string | null } }),
    supabase
      .from('creator_profiles')
      .select('xp')
      .eq('profile_id', profileId)
      .maybeSingle(),
    patientId
      ? supabase
          .from('referrals')
          .select('*', { count: 'exact', head: true })
          .eq('referrer_id', patientId)
          .eq('status', 'converted')
      : Promise.resolve({ count: 0 as number | null }),
  ])

  let referralCode = patient?.referral_code ?? ''
  if (patientId && !referralCode) {
    referralCode = generateReferralCode()
    await supabase
      .from('patients')
      .update({ referral_code: referralCode })
      .eq('id', patientId)
  }

  const unlocked: UnlockedAchievement[] = (userAchievements ?? [])
    .filter(ua => ua.achievement)
    .map(ua => ({
      ...(ua.achievement as unknown as Achievement),
      unlocked_at: ua.unlocked_at,
      shared: ua.shared,
    }))

  const patientXp = patient?.xp ?? 0
  const creatorXp = creator?.xp ?? 0
  const totalXp = patientXp + creatorXp
  const level = patient?.level ?? Math.floor(totalXp / 100) + 1

  return {
    achievements: (achievements ?? []) as unknown as Achievement[],
    unlocked,
    xp: totalXp,
    level,
    referralCode,
    referralCount: referralCount ?? 0,
  }
}

/**
 * Calcula progresso atual em direção às próximas N conquistas bloqueadas.
 * Usado pelo hub /conquistas pra renderizar barra "X/Y" em cards próximos
 * a desbloquear. Suporta apenas counter-style condition_types — outros
 * (subscription_tier, weight_loss, etc) são pulados.
 */
export async function getAchievementsProgress(
  patientId: string,
  topN: number = 12,
): Promise<Record<string, { current: number; target: number }>> {
  const supabase = await createClient()
  const result: Record<string, { current: number; target: number }> = {}

  const { data: allAchievements } = await supabase
    .from('achievements')
    .select('id, condition_json, sort_order, is_hidden')
    .order('sort_order')

  const { data: unlocked } = await supabase
    .from('user_achievements')
    .select('achievement_id')
    .eq('patient_id', patientId)

  const unlockedIds = new Set((unlocked ?? []).map((u) => u.achievement_id))
  const locked = (allAchievements ?? []).filter(
    (a) => !unlockedIds.has(a.id) && !a.is_hidden,
  )

  // Resolve profile_id uma vez (usado por content_comments)
  const { data: patientRow } = await supabase
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle()
  const profileId = patientRow?.profile_id ?? null

  let processed = 0
  for (const ach of locked) {
    if (processed >= topN) break
    const cond = ach.condition_json as { type?: string; value?: number } | null
    const target = cond?.value
    if (!cond?.type || typeof target !== 'number') continue

    let current = 0
    switch (cond.type) {
      case 'checkin_count':
      case 'streak': {
        const { count } = await supabase
          .from('daily_checkins')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
        current = count ?? 0
        break
      }
      case 'workout_count': {
        const { count } = await supabase
          .from('workout_completions')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
        current = count ?? 0
        break
      }
      case 'meals_logged': {
        const { count } = await supabase
          .from('meal_completions')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
        current = count ?? 0
        break
      }
      case 'weight_count': {
        const { count } = await supabase
          .from('daily_checkins')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
          .not('weight_kg', 'is', null)
        current = count ?? 0
        break
      }
      case 'lab_exam_count': {
        const { count } = await supabase
          .from('lab_exams')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
        current = count ?? 0
        break
      }
      case 'booking_count':
      case 'appointments_confirmed': {
        const { count } = await supabase
          .from('appointments')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
          .eq('status', 'confirmed')
        current = count ?? 0
        break
      }
      case 'body_composition_count': {
        const { count } = await supabase
          .from('body_compositions')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
        current = count ?? 0
        break
      }
      case 'apex_message_count': {
        const { count } = await supabase
          .from('chat_histories')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
          .eq('role', 'user')
        current = count ?? 0
        break
      }
      case 'comment_count': {
        if (!profileId) break
        const { count } = await supabase
          .from('content_comments')
          .select('*', { count: 'exact', head: true })
          .eq('profile_id', profileId)
        current = count ?? 0
        break
      }
      case 'booking_review_count': {
        const { count } = await supabase
          .from('doctor_reviews')
          .select('*', { count: 'exact', head: true })
          .eq('patient_id', patientId)
        current = count ?? 0
        break
      }
      case 'follow_creator_count': {
        if (!profileId) break
        const { count } = await supabase
          .from('creator_follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_profile_id', profileId)
        current = count ?? 0
        break
      }
      default:
        continue
    }

    if (current > 0 && current < target) {
      result[ach.id] = { current, target }
      processed++
    }
  }

  return result
}

export async function shareAchievement(
  patientId: string,
  achievementId: string
): Promise<Achievement[]> {
  const supabase = await createClient()

  await supabase
    .from('user_achievements')
    .update({ shared: true })
    .eq('patient_id', patientId)
    .eq('achievement_id', achievementId)

  return checkAchievements(supabase, patientId, ['social'])
}

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}
