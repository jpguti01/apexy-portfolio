export type AnalyticsEvent =
  | { name: 'onboarding_started'; props: Record<string, never> }
  | { name: 'onboarding_step_completed'; props: { step_index: number; step_name: string } }
  | { name: 'onboarding_abandoned'; props: { last_step: number; time_spent_ms: number } }
  | { name: 'onboarding_completed'; props: { duration_ms: number } }
  | { name: 'ai_plan_generation_started'; props: { quiz_hash: string } }
  | { name: 'ai_plan_generation_succeeded'; props: { tokens_in: number; tokens_out: number; cost_usd: number; latency_ms: number } }
  | { name: 'ai_plan_generation_failed'; props: { error_kind: string; retry_count: number; fell_back_to_template: boolean } }
  | { name: 'ai_plan_regenerated'; props: { days_since_last: number } }
  | { name: 'tier_gate_blocked'; props: { feature: string; tier: string } }
  | { name: 'tier_changed'; props: { from: string | null; to: string; reason: string } }
  | { name: 'nutri_chat_rate_limited'; props: { tier: string; limit: number } }
  | { name: 'upgrade_cta_clicked'; props: { from_screen: string; target_tier: string } }
  | { name: 'food_photo_capture_started'; props: { from: 'hoje' | 'chat' } }
  | {
      name: 'food_photo_analysis_succeeded'
      props: {
        confidence: 'high' | 'medium' | 'low'
        items_count: number
        catalog_match_ratio: number
        latency_ms: number
        tier: string
      }
    }
  | { name: 'food_photo_analysis_failed'; props: { error_kind: string; tier: string } }
  | {
      name: 'food_log_saved'
      props: {
        source: 'photo' | 'chat' | 'manual'
        items_count: number
        edited_before_save: boolean
        catalog_match_ratio: number
      }
    }
  | { name: 'food_log_limit_reached'; props: { tier: string; limit: number } }
  | { name: 'auto_plans_generated'; props: { signature_hash: string } }
  | {
      name: 'starter_plans_generated'
      props: {
        engine_version: string
        training_level: number
        nutrition_level: number
        external_model_call: boolean
      }
    }
  | {
      name: 'starter_plans_whatsapp_delivery'
      props: { status: string; error_count: number }
    }
  | { name: 'plan_regenerated'; props: { kind: string; tier: string } }
  | { name: 'plan_meal_swapped'; props: Record<string, never> }
  | { name: 'plan_exercise_swapped'; props: Record<string, never> }
  | { name: 'clinical_block_triggered'; props: { condition_codes: string[]; action: string } }
  | {
      name: 'clinical_red_flag_intercepted'
      props: { category: 'acute_medical_emergency' | 'self_harm_emergency' }
    }
  // ---------- Tokens engagement loop (Sprint Tokens IA) ----------
  | {
      name: 'tokens_earned'
      props: {
        reason: string
        delta: number
        balance_after: number
        source_kind?: string | null
        source_id?: string | null
      }
    }
  | {
      name: 'tokens_spent'
      props: { feature: string; delta: number; balance_after: number }
    }
  | {
      name: 'tokens_cap_blocked'
      props: { delta_lost: number; cap_remaining_days: number }
    }
  | {
      name: 'share_link_created'
      props: { surface: string; surface_id: string | null }
    }
  | {
      name: 'share_link_clicked'
      props: { share_link_id: string; was_first_unique_click: boolean; surface: string }
    }
  | {
      name: 'milestone_unlocked'
      props: {
        milestone_code: string
        reward_kind: string
        reward_value: number
        source_id: string | null
      }
    };
