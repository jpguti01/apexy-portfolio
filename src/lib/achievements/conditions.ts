import { SupabaseClient } from '@supabase/supabase-js'
import type { ConditionType } from '@/types/achievements'

type Evaluator = (
  supabase: SupabaseClient,
  patientId: string,
  value: number
) => Promise<boolean>

async function checkinCount(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('daily_checkins')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
  return (count ?? 0) >= value
}

async function streak(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { data } = await supabase
    .from('daily_checkins')
    .select('date')
    .eq('patient_id', patientId)
    .order('date', { ascending: false })
    .limit(value)

  if (!data || data.length < value) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = 0; i < value; i++) {
    const expected = new Date(today)
    expected.setDate(expected.getDate() - i)
    const expectedStr = expected.toISOString().split('T')[0]
    if (!data.some(d => d.date === expectedStr)) return false
  }
  return true
}

async function weightCount(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('daily_checkins')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .not('weight_kg', 'is', null)
  return (count ?? 0) >= value
}

async function weightLoss(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { data: first } = await supabase
    .from('daily_checkins')
    .select('weight_kg')
    .eq('patient_id', patientId)
    .not('weight_kg', 'is', null)
    .order('date', { ascending: true })
    .limit(1)
    .maybeSingle()

  const { data: last } = await supabase
    .from('daily_checkins')
    .select('weight_kg')
    .eq('patient_id', patientId)
    .not('weight_kg', 'is', null)
    .order('date', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!first?.weight_kg || !last?.weight_kg) return false
  return (first.weight_kg - last.weight_kg) >= value
}

async function muscleGain(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { data: first } = await supabase
    .from('body_compositions')
    .select('muscle_mass_kg')
    .eq('patient_id', patientId)
    .not('muscle_mass_kg', 'is', null)
    .order('recorded_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  const { data: last } = await supabase
    .from('body_compositions')
    .select('muscle_mass_kg')
    .eq('patient_id', patientId)
    .not('muscle_mass_kg', 'is', null)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!first?.muscle_mass_kg || !last?.muscle_mass_kg) return false
  return (last.muscle_mass_kg - first.muscle_mass_kg) >= value
}

async function workoutCount(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('workout_completions')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
  return (count ?? 0) >= value
}

async function hydrationStreak(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { data } = await supabase
    .from('daily_checkins')
    .select('date')
    .eq('patient_id', patientId)
    .eq('followed_plan', true)
    .order('date', { ascending: false })
    .limit(value)

  if (!data || data.length < value) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = 0; i < value; i++) {
    const expected = new Date(today)
    expected.setDate(expected.getDate() - i)
    const expectedStr = expected.toISOString().split('T')[0]
    if (!data.some(d => d.date === expectedStr)) return false
  }
  return true
}

async function mealsLogged(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('daily_checkins')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('followed_plan', true)
  return (count ?? 0) >= value
}

async function planCount(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('nutrition_plans')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
  return (count ?? 0) >= value
}

async function proPlanCount(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('nutrition_plans')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .not('doctor_id', 'is', null)
  return (count ?? 0) >= value
}

async function shareCount(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('user_achievements')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .eq('shared', true)
  return (count ?? 0) >= value
}

async function referralCount(supabase: SupabaseClient, patientId: string, value: number): Promise<boolean> {
  const { count } = await supabase
    .from('referrals')
    .select('*', { count: 'exact', head: true })
    .eq('referrer_id', patientId)
    .eq('status', 'converted')
  return (count ?? 0) >= value
}

import {
  xpThreshold,
  levelThreshold,
  bodyCompositionCount,
  bodyFatDrop,
  appointmentsConfirmed,
  subscriptionTier,
  accountAgeDays,
  onboardingCompleted,
  morningCheckin,
  workoutStreak,
  checkinAllWeekdays,
  checkinFullWeek,
  streakWeekendWeeks,
  postSaveCount,
  commentCount,
  followCreatorCount,
  apexMessageCount,
  apexLateNight,
  wearableSynced,
  wearableStepsStreak,
  wearableSleepStreak,
  labExamCount,
  tokensSpentCount,
  tokensGrandprize,
  bookingCount,
  bookingReviewCount,
  pwaInstalled,
  whatsappInviteSent,
  postPublishedCount,
  tutorialWatchedCount,
  tutorialFromDoctorWatched,
  voiceCommandCount,
} from './new-conditions'

export const evaluators: Record<ConditionType, Evaluator> = {
  checkin_count: checkinCount,
  streak,
  streak_weekend_weeks: streakWeekendWeeks as Evaluator,
  weight_count: weightCount,
  weight_loss: weightLoss,
  muscle_gain: muscleGain,
  workout_count: workoutCount,
  workout_streak: workoutStreak as Evaluator,
  hydration_streak: hydrationStreak,
  meals_logged: mealsLogged,
  plan_count: planCount,
  pro_plan_count: proPlanCount,
  share_count: shareCount,
  referral_count: referralCount,
  xp_threshold: xpThreshold as Evaluator,
  level_threshold: levelThreshold as Evaluator,
  body_fat_drop: bodyFatDrop as Evaluator,
  body_composition_count: bodyCompositionCount as Evaluator,
  appointments_confirmed: appointmentsConfirmed as Evaluator,
  subscription_tier: subscriptionTier as unknown as Evaluator,
  account_age_days: accountAgeDays as Evaluator,
  onboarding_completed: onboardingCompleted as Evaluator,
  checkin_all_weekdays: checkinAllWeekdays as Evaluator,
  checkin_full_week: checkinFullWeek as Evaluator,
  morning_checkin: morningCheckin as Evaluator,
  post_save_count: postSaveCount as Evaluator,
  comment_count: commentCount as Evaluator,
  follow_creator_count: followCreatorCount as Evaluator,
  apex_message_count: apexMessageCount as Evaluator,
  apex_late_night: apexLateNight as Evaluator,
  wearable_synced: wearableSynced as Evaluator,
  wearable_steps_streak: wearableStepsStreak as Evaluator,
  wearable_sleep_streak: wearableSleepStreak as Evaluator,
  lab_exam_count: labExamCount as Evaluator,
  tokens_spent_count: tokensSpentCount as Evaluator,
  tokens_grandprize: tokensGrandprize as Evaluator,
  booking_count: bookingCount as Evaluator,
  booking_review_count: bookingReviewCount as Evaluator,
  pwa_installed: pwaInstalled as Evaluator,
  whatsapp_invite_sent: whatsappInviteSent as Evaluator,
  post_published_count: postPublishedCount as Evaluator,
  tutorial_watched_count: tutorialWatchedCount as Evaluator,
  tutorial_from_doctor_watched: tutorialFromDoctorWatched as Evaluator,
  voice_command_count: voiceCommandCount as Evaluator,
}
