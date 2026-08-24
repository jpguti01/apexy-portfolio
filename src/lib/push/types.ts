export type PushTriggerType =
  | 'checkin_reminder'
  | 'streak_at_risk'
  | 'quest_available'
  | 'appointment_reminder'

export interface PushPayload {
  title: string
  body: string
  click_action?: string
  icon?: string
  tag?: string
}

export interface PushEligibilityInput {
  optIn: boolean
  triggerEnabled: boolean
  hourOfDay: number
  dispatchedTodayCount: number
}

export interface PushEligibilityResult {
  ok: boolean
  reason?: 'opt_out' | 'trigger_disabled' | 'quiet_hours' | 'cap_reached'
}
