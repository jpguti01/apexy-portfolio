-- CORRECTIVE: 20260430_003 introduziu o policy workout_plans_specialty_gate
-- com subquery errada (id = created_by, mas created_by é FK pra profiles, não doctors).
-- Resultado: gate sempre retornava NULL → specialty_allows_plan_type(NULL, 'workout') → true.
-- Inerte. Psicólogo passava direto. Esta migration corrige usando profile_id.

DROP POLICY IF EXISTS "workout_plans_specialty_gate" ON public.workout_plans;

CREATE POLICY "workout_plans_specialty_gate" ON public.workout_plans
  AS RESTRICTIVE
  FOR INSERT
  WITH CHECK (
    public.specialty_allows_plan_type(
      (SELECT d.specialty FROM public.doctors d WHERE d.profile_id = created_by),
      'workout'
    )
  );

COMMENT ON POLICY "workout_plans_specialty_gate" ON public.workout_plans IS
  'Defense in depth: bloqueia INSERT por especialidade no DB layer (UI/API gates já existem em /prescricoes). created_by referencia profiles.id, não doctors.id — subquery faz join via doctors.profile_id.';
