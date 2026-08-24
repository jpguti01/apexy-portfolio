-- Apexy Intelligence Layer v1
-- Unified analytics, patient scores, safety signals and anonymized cohort views.

-- =========================================================
-- Analytics event contract
-- =========================================================
ALTER TABLE public.analytics_events
  ADD COLUMN IF NOT EXISTS event_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'server'
    CHECK (source IN ('server', 'client', 'cron', 'api', 'webhook', 'mobile', 'connect')),
  ADD COLUMN IF NOT EXISTS session_id text,
  ADD COLUMN IF NOT EXISTS context_json jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_analytics_events_profile_created
  ON public.analytics_events (profile_id, created_at DESC)
  WHERE profile_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_analytics_events_patient_created
  ON public.analytics_events (patient_id, created_at DESC)
  WHERE patient_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_analytics_events_source_created
  ON public.analytics_events (source, created_at DESC);

DROP POLICY IF EXISTS analytics_events_insert_own ON public.analytics_events;
CREATE POLICY analytics_events_insert_own ON public.analytics_events
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      profile_id IS NULL
      OR profile_id IN (
        SELECT id FROM public.profiles WHERE user_id = auth.uid()
      )
    )
    AND (
      patient_id IS NULL
      OR patient_id IN (
        SELECT p.id
        FROM public.patients p
        JOIN public.profiles pr ON pr.id = p.profile_id
        WHERE pr.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS analytics_events_admin_insert ON public.analytics_events;
CREATE POLICY analytics_events_admin_insert ON public.analytics_events
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

CREATE TABLE IF NOT EXISTS public.analytics_event_taxonomy (
  event_name text PRIMARY KEY,
  area text NOT NULL
    CHECK (area IN ('acquisition', 'activation', 'engagement', 'ai', 'marketplace', 'clinical', 'billing', 'settings', 'connect', 'research', 'ops')),
  description text NOT NULL,
  event_version integer NOT NULL DEFAULT 1,
  is_conversion boolean NOT NULL DEFAULT false,
  pii_policy text NOT NULL DEFAULT 'no_pii'
    CHECK (pii_policy IN ('no_pii', 'pseudonymous', 'clinical_sensitive', 'financial_sensitive')),
  owner text NOT NULL DEFAULT 'product',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_analytics_event_taxonomy_updated_at ON public.analytics_event_taxonomy;
CREATE TRIGGER trg_analytics_event_taxonomy_updated_at
  BEFORE UPDATE ON public.analytics_event_taxonomy
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.analytics_event_taxonomy ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS analytics_event_taxonomy_select ON public.analytics_event_taxonomy;
CREATE POLICY analytics_event_taxonomy_select ON public.analytics_event_taxonomy
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS analytics_event_taxonomy_admin_all ON public.analytics_event_taxonomy;
CREATE POLICY analytics_event_taxonomy_admin_all ON public.analytics_event_taxonomy
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

INSERT INTO public.analytics_event_taxonomy
  (event_name, area, description, is_conversion, pii_policy, owner)
VALUES
  ('settings_section_viewed', 'settings', 'User opened a settings section.', false, 'pseudonymous', 'product'),
  ('settings_field_saved', 'settings', 'User saved a settings field.', false, 'pseudonymous', 'product'),
  ('doctor_lead_form_complete', 'acquisition', 'Doctor completed the lead form.', true, 'pseudonymous', 'growth'),
  ('signup_completed', 'activation', 'User completed account signup.', true, 'pseudonymous', 'growth'),
  ('appointment_booked', 'marketplace', 'Patient booked an appointment.', true, 'pseudonymous', 'marketplace'),
  ('appointment_paid', 'billing', 'Appointment payment was completed.', true, 'financial_sensitive', 'billing'),
  ('food_photo_saved', 'engagement', 'Patient saved a food log from photo analysis.', false, 'clinical_sensitive', 'product'),
  ('tokens_earned', 'engagement', 'Patient earned Apexy tokens.', false, 'pseudonymous', 'product'),
  ('apex_tool_called', 'ai', 'Apex executed a tool call.', false, 'clinical_sensitive', 'ai'),
  ('connect_health_sync_completed', 'connect', 'First-party mobile health sync completed.', false, 'clinical_sensitive', 'connect'),
  ('intelligence_refresh_completed', 'ops', 'Apexy Intelligence refresh finished.', false, 'pseudonymous', 'ops')
ON CONFLICT (event_name) DO UPDATE SET
  area = EXCLUDED.area,
  description = EXCLUDED.description,
  is_conversion = EXCLUDED.is_conversion,
  pii_policy = EXCLUDED.pii_policy,
  owner = EXCLUDED.owner,
  active = true,
  updated_at = now();

-- =========================================================
-- Scores and safety signals
-- =========================================================
CREATE TABLE IF NOT EXISTS public.apex_patient_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  score_date date NOT NULL DEFAULT current_date,
  longevity_score integer NOT NULL CHECK (longevity_score BETWEEN 0 AND 100),
  consistency_score integer NOT NULL CHECK (consistency_score BETWEEN 0 AND 100),
  recovery_score integer NOT NULL CHECK (recovery_score BETWEEN 0 AND 100),
  data_completeness_score integer NOT NULL CHECK (data_completeness_score BETWEEN 0 AND 100),
  insight_level text NOT NULL DEFAULT 'baseline'
    CHECK (insight_level IN ('insufficient', 'baseline', 'watch', 'strong')),
  recommendation_key text NOT NULL DEFAULT 'baseline',
  drivers_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  calculated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, score_date)
);

CREATE INDEX IF NOT EXISTS apex_patient_scores_patient_date_idx
  ON public.apex_patient_scores (patient_id, score_date DESC);

CREATE INDEX IF NOT EXISTS apex_patient_scores_level_idx
  ON public.apex_patient_scores (insight_level, score_date DESC);

ALTER TABLE public.apex_patient_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS apex_patient_scores_patient_select ON public.apex_patient_scores;
CREATE POLICY apex_patient_scores_patient_select ON public.apex_patient_scores
  FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS apex_patient_scores_doctor_select ON public.apex_patient_scores;
CREATE POLICY apex_patient_scores_doctor_select ON public.apex_patient_scores
  FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.doctors d ON d.id = p.assigned_doctor_id
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS apex_patient_scores_admin_select ON public.apex_patient_scores;
CREATE POLICY apex_patient_scores_admin_select ON public.apex_patient_scores
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

CREATE TABLE IF NOT EXISTS public.apex_safety_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  source_event_id uuid REFERENCES public.analytics_events(id) ON DELETE SET NULL,
  source_table text,
  source_id uuid,
  source_date date NOT NULL DEFAULT current_date,
  signal_key text NOT NULL,
  severity text NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('info', 'low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'acknowledged', 'resolved', 'dismissed')),
  confidence numeric(4,3) NOT NULL DEFAULT 0.700
    CHECK (confidence >= 0 AND confidence <= 1),
  title text NOT NULL,
  summary text NOT NULL,
  recommended_action text,
  evidence_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  acknowledged_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, signal_key, source_date)
);

CREATE INDEX IF NOT EXISTS apex_safety_signals_status_severity_idx
  ON public.apex_safety_signals (status, severity, created_at DESC);

CREATE INDEX IF NOT EXISTS apex_safety_signals_patient_idx
  ON public.apex_safety_signals (patient_id, created_at DESC)
  WHERE patient_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS apex_safety_signals_doctor_idx
  ON public.apex_safety_signals (doctor_id, created_at DESC)
  WHERE doctor_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_apex_safety_signals_updated_at ON public.apex_safety_signals;
CREATE TRIGGER trg_apex_safety_signals_updated_at
  BEFORE UPDATE ON public.apex_safety_signals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.apex_safety_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS apex_safety_signals_patient_select ON public.apex_safety_signals;
CREATE POLICY apex_safety_signals_patient_select ON public.apex_safety_signals
  FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.profiles pr ON pr.id = p.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS apex_safety_signals_doctor_select ON public.apex_safety_signals;
CREATE POLICY apex_safety_signals_doctor_select ON public.apex_safety_signals
  FOR SELECT TO authenticated
  USING (
    doctor_id IN (
      SELECT d.id
      FROM public.doctors d
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
    )
    OR patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.doctors d ON d.id = p.assigned_doctor_id
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS apex_safety_signals_doctor_update ON public.apex_safety_signals;
CREATE POLICY apex_safety_signals_doctor_update ON public.apex_safety_signals
  FOR UPDATE TO authenticated
  USING (
    doctor_id IN (
      SELECT d.id
      FROM public.doctors d
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
    )
    OR patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.doctors d ON d.id = p.assigned_doctor_id
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
    )
  )
  WITH CHECK (
    doctor_id IN (
      SELECT d.id
      FROM public.doctors d
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
    )
    OR patient_id IN (
      SELECT p.id
      FROM public.patients p
      JOIN public.doctors d ON d.id = p.assigned_doctor_id
      JOIN public.profiles pr ON pr.id = d.profile_id
      WHERE pr.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS apex_safety_signals_admin_all ON public.apex_safety_signals;
CREATE POLICY apex_safety_signals_admin_all ON public.apex_safety_signals
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- =========================================================
-- Privacy-safe research cohorts
-- =========================================================
CREATE TABLE IF NOT EXISTS public.apex_research_cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_key text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  inclusion_rules_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  min_sample_size integer NOT NULL DEFAULT 10 CHECK (min_sample_size >= 5),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'paused', 'archived')),
  created_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.apex_research_cohort_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id uuid NOT NULL REFERENCES public.apex_research_cohorts(id) ON DELETE CASCADE,
  snapshot_date date NOT NULL DEFAULT current_date,
  sample_size integer NOT NULL CHECK (sample_size >= 0),
  metrics_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  provenance_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cohort_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS apex_research_cohort_snapshots_date_idx
  ON public.apex_research_cohort_snapshots (snapshot_date DESC);

DROP TRIGGER IF EXISTS trg_apex_research_cohorts_updated_at ON public.apex_research_cohorts;
CREATE TRIGGER trg_apex_research_cohorts_updated_at
  BEFORE UPDATE ON public.apex_research_cohorts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.apex_research_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.apex_research_cohort_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS apex_research_cohorts_admin_all ON public.apex_research_cohorts;
CREATE POLICY apex_research_cohorts_admin_all ON public.apex_research_cohorts
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

DROP POLICY IF EXISTS apex_research_snapshots_admin_all ON public.apex_research_cohort_snapshots;
CREATE POLICY apex_research_snapshots_admin_all ON public.apex_research_cohort_snapshots
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- =========================================================
-- Daily analytical views
-- =========================================================
CREATE OR REPLACE VIEW public.analytics_daily_patient_facts
WITH (security_invoker = true) AS
WITH days AS (
  SELECT patient_id, date AS fact_date FROM public.daily_checkins
  UNION
  SELECT patient_id, date AS fact_date FROM public.meal_completions
  UNION
  SELECT patient_id, COALESCE(date, completed_at::date, started_at::date) AS fact_date
  FROM public.workout_completions
  WHERE COALESCE(date, completed_at::date, started_at::date) IS NOT NULL
  UNION
  SELECT patient_id, date AS fact_date FROM public.food_logs
  UNION
  SELECT patient_id, recorded_at::date AS fact_date FROM public.connect_biometric_records
  UNION
  SELECT patient_id, sleep_end::date AS fact_date FROM public.connect_sleep_records
),
checkins AS (
  SELECT
    patient_id,
    date AS fact_date,
    true AS checkin_done,
    bool_or(COALESCE(trained, false)) AS trained,
    bool_or(COALESCE(followed_plan, false)) AS followed_plan,
    avg(weight_kg) FILTER (WHERE weight_kg IS NOT NULL) AS weight_kg,
    avg(sleep_hours) FILTER (WHERE sleep_hours IS NOT NULL) AS sleep_hours,
    avg(sleep_score) FILTER (WHERE sleep_score IS NOT NULL) AS sleep_score,
    avg(recovery_score) FILTER (WHERE recovery_score IS NOT NULL) AS recovery_score,
    avg(hr_rest_bpm) FILTER (WHERE hr_rest_bpm IS NOT NULL) AS resting_hr_bpm,
    max(steps) FILTER (WHERE steps IS NOT NULL) AS steps,
    max(data_origin) AS data_origin
  FROM public.daily_checkins
  GROUP BY patient_id, date
),
meals AS (
  SELECT patient_id, date AS fact_date, count(*)::integer AS meals_completed
  FROM public.meal_completions
  GROUP BY patient_id, date
),
workouts AS (
  SELECT
    patient_id,
    COALESCE(date, completed_at::date, started_at::date) AS fact_date,
    count(*)::integer AS workouts_completed,
    sum(duration_min)::integer AS workout_minutes,
    avg(hr_avg_bpm) FILTER (WHERE hr_avg_bpm IS NOT NULL) AS workout_hr_avg_bpm
  FROM public.workout_completions
  WHERE COALESCE(date, completed_at::date, started_at::date) IS NOT NULL
  GROUP BY patient_id, COALESCE(date, completed_at::date, started_at::date)
),
foods AS (
  SELECT
    patient_id,
    date AS fact_date,
    count(*)::integer AS food_logs,
    sum(total_kcal)::integer AS food_kcal,
    sum(total_protein_g)::numeric AS food_protein_g
  FROM public.food_logs
  GROUP BY patient_id, date
),
biometrics AS (
  SELECT
    patient_id,
    recorded_at::date AS fact_date,
    count(*)::integer AS connected_biometrics_count,
    count(DISTINCT metric)::integer AS connected_biometrics_metrics
  FROM public.connect_biometric_records
  GROUP BY patient_id, recorded_at::date
),
sleep AS (
  SELECT
    patient_id,
    sleep_end::date AS fact_date,
    count(*)::integer AS connected_sleep_count,
    avg(sleep_score) FILTER (WHERE sleep_score IS NOT NULL) AS connected_sleep_score,
    avg(recovery_score) FILTER (WHERE recovery_score IS NOT NULL) AS connected_recovery_score,
    avg(resting_hr_bpm) FILTER (WHERE resting_hr_bpm IS NOT NULL) AS connected_resting_hr_bpm,
    avg(hrv_ms) FILTER (WHERE hrv_ms IS NOT NULL) AS connected_hrv_ms
  FROM public.connect_sleep_records
  GROUP BY patient_id, sleep_end::date
)
SELECT
  d.patient_id,
  p.profile_id,
  p.assigned_doctor_id,
  d.fact_date,
  COALESCE(c.checkin_done, false) AS checkin_done,
  COALESCE(c.trained, false) AS trained,
  COALESCE(c.followed_plan, false) AS followed_plan,
  round(c.weight_kg, 2) AS weight_kg,
  round(c.sleep_hours, 2) AS sleep_hours,
  round(COALESCE(c.sleep_score, s.connected_sleep_score), 2) AS sleep_score,
  round(COALESCE(c.recovery_score, s.connected_recovery_score), 2) AS recovery_score,
  round(COALESCE(c.resting_hr_bpm, s.connected_resting_hr_bpm), 2) AS resting_hr_bpm,
  c.steps,
  c.data_origin,
  COALESCE(m.meals_completed, 0) AS meals_completed,
  COALESCE(w.workouts_completed, 0) AS workouts_completed,
  COALESCE(w.workout_minutes, 0) AS workout_minutes,
  round(w.workout_hr_avg_bpm, 2) AS workout_hr_avg_bpm,
  COALESCE(f.food_logs, 0) AS food_logs,
  COALESCE(f.food_kcal, 0) AS food_kcal,
  round(COALESCE(f.food_protein_g, 0), 2) AS food_protein_g,
  COALESCE(b.connected_biometrics_count, 0) AS connected_biometrics_count,
  COALESCE(b.connected_biometrics_metrics, 0) AS connected_biometrics_metrics,
  COALESCE(s.connected_sleep_count, 0) AS connected_sleep_count,
  round(s.connected_hrv_ms, 2) AS connected_hrv_ms
FROM days d
JOIN public.patients p ON p.id = d.patient_id
LEFT JOIN checkins c ON c.patient_id = d.patient_id AND c.fact_date = d.fact_date
LEFT JOIN meals m ON m.patient_id = d.patient_id AND m.fact_date = d.fact_date
LEFT JOIN workouts w ON w.patient_id = d.patient_id AND w.fact_date = d.fact_date
LEFT JOIN foods f ON f.patient_id = d.patient_id AND f.fact_date = d.fact_date
LEFT JOIN biometrics b ON b.patient_id = d.patient_id AND b.fact_date = d.fact_date
LEFT JOIN sleep s ON s.patient_id = d.patient_id AND s.fact_date = d.fact_date;

CREATE OR REPLACE VIEW public.analytics_doctor_funnel_daily
WITH (security_invoker = true) AS
WITH days AS (
  SELECT doctor_id, viewed_at::date AS fact_date FROM public.doctor_profile_views
  UNION
  SELECT doctor_id, viewed_at::date AS fact_date FROM public.marketplace_post_views
  UNION
  SELECT doctor_id, created_at::date AS fact_date FROM public.appointments
),
base AS (
  SELECT
    d.doctor_id,
    d.fact_date,
    doc.trust_tier,
    COALESCE(pv.profile_views, 0) AS profile_views,
    COALESCE(mp.post_views, 0) AS post_views,
    COALESCE(ap.appointments_started, 0) AS appointments_started,
    COALESCE(ap.appointments_confirmed, 0) AS appointments_confirmed,
    COALESCE(ap.marketplace_appointments, 0) AS marketplace_appointments,
    COALESCE(pay.paid_count, 0) AS paid_count,
    COALESCE(pay.paid_amount, 0) AS paid_amount
  FROM days d
  JOIN public.doctors doc ON doc.id = d.doctor_id
  LEFT JOIN (
    SELECT doctor_id, viewed_at::date AS fact_date, count(*)::integer AS profile_views
    FROM public.doctor_profile_views
    GROUP BY doctor_id, viewed_at::date
  ) pv ON pv.doctor_id = d.doctor_id AND pv.fact_date = d.fact_date
  LEFT JOIN (
    SELECT doctor_id, viewed_at::date AS fact_date, count(*)::integer AS post_views
    FROM public.marketplace_post_views
    GROUP BY doctor_id, viewed_at::date
  ) mp ON mp.doctor_id = d.doctor_id AND mp.fact_date = d.fact_date
  LEFT JOIN (
    SELECT
      doctor_id,
      created_at::date AS fact_date,
      count(*)::integer AS appointments_started,
      count(*) FILTER (WHERE status IN ('confirmed', 'completed'))::integer AS appointments_confirmed,
      count(*) FILTER (WHERE acquisition_source = 'marketplace' OR attributed_source IS NOT NULL)::integer AS marketplace_appointments
    FROM public.appointments
    GROUP BY doctor_id, created_at::date
  ) ap ON ap.doctor_id = d.doctor_id AND ap.fact_date = d.fact_date
  LEFT JOIN (
    SELECT
      a.doctor_id,
      p.created_at::date AS fact_date,
      count(*) FILTER (WHERE p.status = 'paid')::integer AS paid_count,
      sum(p.amount) FILTER (WHERE p.status = 'paid') AS paid_amount
    FROM public.payments p
    JOIN public.appointments a ON a.id = p.appointment_id
    GROUP BY a.doctor_id, p.created_at::date
  ) pay ON pay.doctor_id = d.doctor_id AND pay.fact_date = d.fact_date
)
SELECT
  *,
  CASE
    WHEN (profile_views + post_views) > 0
      THEN round((appointments_started::numeric / (profile_views + post_views)) * 100, 2)
    ELSE 0
  END AS booking_rate_pct,
  CASE
    WHEN appointments_started > 0
      THEN round((appointments_confirmed::numeric / appointments_started) * 100, 2)
    ELSE 0
  END AS confirmation_rate_pct
FROM base;

CREATE OR REPLACE VIEW public.analytics_apex_usage_daily
WITH (security_invoker = true) AS
SELECT
  created_at::date AS usage_date,
  COALESCE(scope, 'unknown') AS scope,
  COALESCE(role, 'unknown') AS role,
  count(*)::integer AS calls,
  count(*) FILTER (WHERE success = true)::integer AS successful_calls,
  count(*) FILTER (WHERE success = false)::integer AS failed_calls,
  round((count(*) FILTER (WHERE success = true)::numeric / NULLIF(count(*), 0)) * 100, 2) AS success_rate_pct,
  count(DISTINCT profile_id)::integer AS unique_profiles,
  count(DISTINCT patient_id)::integer AS unique_patients,
  count(DISTINCT doctor_id)::integer AS unique_doctors,
  count(DISTINCT tool_name)::integer AS unique_tools
FROM public.apex_audit
GROUP BY created_at::date, COALESCE(scope, 'unknown'), COALESCE(role, 'unknown');

CREATE OR REPLACE VIEW public.analytics_connect_ingestion_daily
WITH (security_invoker = true) AS
WITH activity AS (
  SELECT patient_id, occurred_at::date AS fact_date, count(*)::integer AS activities
  FROM public.connect_activity_records
  GROUP BY patient_id, occurred_at::date
),
biometrics AS (
  SELECT patient_id, recorded_at::date AS fact_date, count(*)::integer AS biometrics
  FROM public.connect_biometric_records
  GROUP BY patient_id, recorded_at::date
),
sleep AS (
  SELECT patient_id, sleep_end::date AS fact_date, count(*)::integer AS sleep_records
  FROM public.connect_sleep_records
  GROUP BY patient_id, sleep_end::date
),
api AS (
  SELECT patient_id, created_at::date AS fact_date, count(*)::integer AS api_calls
  FROM public.connect_api_audit_logs
  WHERE patient_id IS NOT NULL
  GROUP BY patient_id, created_at::date
),
days AS (
  SELECT patient_id, fact_date FROM activity
  UNION SELECT patient_id, fact_date FROM biometrics
  UNION SELECT patient_id, fact_date FROM sleep
  UNION SELECT patient_id, fact_date FROM api
)
SELECT
  d.patient_id,
  p.assigned_doctor_id,
  d.fact_date,
  COALESCE(a.activities, 0) AS activities,
  COALESCE(b.biometrics, 0) AS biometrics,
  COALESCE(s.sleep_records, 0) AS sleep_records,
  COALESCE(api.api_calls, 0) AS api_calls,
  (COALESCE(a.activities, 0) + COALESCE(b.biometrics, 0) + COALESCE(s.sleep_records, 0)) AS health_records
FROM days d
JOIN public.patients p ON p.id = d.patient_id
LEFT JOIN activity a ON a.patient_id = d.patient_id AND a.fact_date = d.fact_date
LEFT JOIN biometrics b ON b.patient_id = d.patient_id AND b.fact_date = d.fact_date
LEFT JOIN sleep s ON s.patient_id = d.patient_id AND s.fact_date = d.fact_date
LEFT JOIN api ON api.patient_id = d.patient_id AND api.fact_date = d.fact_date;

CREATE OR REPLACE VIEW public.analytics_research_cohort_daily
WITH (security_invoker = true) AS
SELECT
  f.fact_date,
  COALESCE(p.subscription_tier, 'unknown') AS subscription_tier,
  COALESCE(p.nutrition_goal, 'unknown') AS nutrition_goal,
  COALESCE(p.activity_level, 'unknown') AS activity_level,
  count(DISTINCT f.patient_id)::integer AS sample_size,
  round(avg(f.sleep_score) FILTER (WHERE f.sleep_score IS NOT NULL), 2) AS avg_sleep_score,
  round(avg(f.recovery_score) FILTER (WHERE f.recovery_score IS NOT NULL), 2) AS avg_recovery_score,
  round(avg(f.steps) FILTER (WHERE f.steps IS NOT NULL), 2) AS avg_steps,
  round((count(*) FILTER (WHERE f.checkin_done)::numeric / NULLIF(count(*), 0)) * 100, 2) AS checkin_rate_pct,
  round((count(*) FILTER (WHERE f.followed_plan)::numeric / NULLIF(count(*), 0)) * 100, 2) AS adherence_rate_pct,
  round((count(*) FILTER (WHERE f.workouts_completed > 0 OR f.trained)::numeric / NULLIF(count(*), 0)) * 100, 2) AS training_rate_pct,
  round((count(*) FILTER (WHERE f.connected_biometrics_count > 0 OR f.connected_sleep_count > 0)::numeric / NULLIF(count(*), 0)) * 100, 2) AS connected_data_rate_pct
FROM public.analytics_daily_patient_facts f
JOIN public.patients p ON p.id = f.patient_id
GROUP BY f.fact_date, COALESCE(p.subscription_tier, 'unknown'), COALESCE(p.nutrition_goal, 'unknown'), COALESCE(p.activity_level, 'unknown')
HAVING count(DISTINCT f.patient_id) >= 5;

GRANT SELECT ON public.analytics_daily_patient_facts TO authenticated;
GRANT SELECT ON public.analytics_doctor_funnel_daily TO authenticated;
GRANT SELECT ON public.analytics_apex_usage_daily TO authenticated;
GRANT SELECT ON public.analytics_connect_ingestion_daily TO authenticated;
GRANT SELECT ON public.analytics_research_cohort_daily TO authenticated;

COMMENT ON TABLE public.apex_patient_scores IS
  'Daily patient intelligence scores computed from Apexy behavioral, wearable and nutrition facts.';
COMMENT ON TABLE public.apex_safety_signals IS
  'Human-in-the-loop safety queue. Signals are recommendations and do not replace clinical judgment.';
COMMENT ON VIEW public.analytics_research_cohort_daily IS
  'Anonymized cohort aggregates with minimum sample size. No patient identifiers are exposed.';
