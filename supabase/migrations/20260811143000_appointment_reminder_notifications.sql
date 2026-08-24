-- Appointment reminders for specialists.
-- Creates a dedicated notification type, push trigger and preference so the
-- specialist gets warned before upcoming consultations without duplicate alerts.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS push_appointment_reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'follow',
    'like',
    'comment',
    'new_pro_patient',
    'new_master_patient',
    'trust_tier_upgrade',
    'progress_photo_uploaded',
    'food_photo_uploaded',
    'workout_media_uploaded',
    'appointment_reminder'
  ));

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_target_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_target_type_check
  CHECK (target_type IN (
    'workout_completion',
    'patient',
    'specialist_assignment',
    'trust_tier',
    'progress_photo',
    'food_log',
    'patient_media_submission',
    'appointment'
  ));

ALTER TABLE public.push_dispatches DROP CONSTRAINT IF EXISTS push_dispatches_trigger_type_check;
ALTER TABLE public.push_dispatches ADD CONSTRAINT push_dispatches_trigger_type_check
  CHECK (trigger_type IN (
    'checkin_reminder',
    'streak_at_risk',
    'quest_available',
    'appointment_reminder'
  ));

CREATE UNIQUE INDEX IF NOT EXISTS notifications_appointment_reminder_once_idx
  ON public.notifications (recipient_id, target_id, type)
  WHERE type = 'appointment_reminder'
    AND target_type = 'appointment'
    AND target_id IS NOT NULL;
