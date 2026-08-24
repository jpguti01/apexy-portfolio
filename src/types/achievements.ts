export type AchievementDifficulty = 'facil' | 'normal' | 'medio' | 'dificil' | 'ultra'

export type AchievementCategory =
  | 'daily'
  | 'weekly'
  | 'milestone'
  | 'social'
  | 'body'
  | 'nutrition'
  | 'consistency'
  | 'journey'
  | 'discovery'
  | 'coach'
  | 'wearables'
  | 'health_data'
  | 'community'
  | 'platform'
  | 'creator'

export type CelebrationType = 'toast' | 'animated' | 'fullscreen'

export type ProofType = 'auto' | 'photo' | 'doctor_measured' | 'manual_checkin'

export type ProofStatus = 'pending' | 'approved' | 'rejected'

export type ConditionType =
  | 'checkin_count'
  | 'streak'
  | 'streak_weekend_weeks'
  | 'weight_count'
  | 'weight_loss'
  | 'muscle_gain'
  | 'workout_count'
  | 'workout_streak'
  | 'hydration_streak'
  | 'meals_logged'
  | 'plan_count'
  | 'pro_plan_count'
  | 'share_count'
  | 'referral_count'
  | 'xp_threshold'
  | 'level_threshold'
  | 'body_fat_drop'
  | 'body_composition_count'
  | 'appointments_confirmed'
  | 'subscription_tier'
  | 'account_age_days'
  | 'onboarding_completed'
  | 'checkin_all_weekdays'
  | 'checkin_full_week'
  | 'morning_checkin'
  | 'post_save_count'
  | 'comment_count'
  | 'follow_creator_count'
  | 'apex_message_count'
  | 'apex_late_night'
  | 'wearable_synced'
  | 'wearable_steps_streak'
  | 'wearable_sleep_streak'
  | 'lab_exam_count'
  | 'tokens_spent_count'
  | 'tokens_grandprize'
  | 'booking_count'
  | 'booking_review_count'
  | 'pwa_installed'
  | 'whatsapp_invite_sent'
  | 'post_published_count'
  | 'tutorial_watched_count'
  | 'tutorial_from_doctor_watched'
  | 'voice_command_count'

export interface AchievementCondition {
  type: ConditionType
  value: number | string
}

export type AchievementRewardType =
  | 'pro_days'
  | 'coupon'
  | 'tokens'
  | 'cosmetic'
  | 'public_badge'
  | 'physical'
  | 'bundle'

export interface AchievementReward {
  type: AchievementRewardType
  value?: number
  percentage?: number
  valid_days?: number
  id?: string
  sku?: string
  items?: AchievementReward[]
}

export interface Achievement {
  id: string
  slug: string
  title: string
  description: string
  icon: string
  category: AchievementCategory
  difficulty: AchievementDifficulty
  celebration: CelebrationType
  xp_reward: number
  condition_json: AchievementCondition
  sort_order: number
  requires_proof: boolean
  proof_type: ProofType
  prerequisite_slug: string | null
  is_hidden: boolean
  reward_json: AchievementReward | null
}

export interface UserAchievement {
  id: string
  patient_id: string
  achievement_id: string
  unlocked_at: string
  shared: boolean
  achievement?: Achievement
}

export interface UnlockedAchievement extends Achievement {
  unlocked_at: string
  shared: boolean
}

export interface AchievementProof {
  id: string
  user_achievement_id: string
  proof_type: ProofType
  photo_url: string | null
  verified_by_doctor_id: string | null
  checkin_id: string | null
  status: ProofStatus
  submitted_at: string
  reviewed_at: string | null
}
