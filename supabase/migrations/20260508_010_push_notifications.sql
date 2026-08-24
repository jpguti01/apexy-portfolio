-- ============================================================================
-- Push Notifications — Plano 5D-3 (categoria D, sub-fase 3)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, endpoint)
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_enabled
  ON public.push_subscriptions(user_id) WHERE enabled = TRUE;

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY push_subscriptions_select_self ON public.push_subscriptions
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY push_subscriptions_insert_self ON public.push_subscriptions
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY push_subscriptions_update_self ON public.push_subscriptions
  FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY push_subscriptions_delete_self ON public.push_subscriptions
  FOR DELETE USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.push_dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('checkin_reminder','streak_at_risk','quest_available')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  click_action TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  delivery_status TEXT NOT NULL DEFAULT 'sent' CHECK (delivery_status IN ('sent','failed','expired'))
);

CREATE INDEX IF NOT EXISTS idx_push_dispatches_user_sent
  ON public.push_dispatches(user_id, sent_at DESC);

ALTER TABLE public.push_dispatches ENABLE ROW LEVEL SECURITY;

CREATE POLICY push_dispatches_select_self ON public.push_dispatches
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY push_dispatches_select_admin ON public.push_dispatches
  FOR SELECT USING (get_my_role() = 'admin');

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS push_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS push_checkin_reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS push_streak_at_risk_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS push_quest_available_enabled BOOLEAN NOT NULL DEFAULT TRUE;
