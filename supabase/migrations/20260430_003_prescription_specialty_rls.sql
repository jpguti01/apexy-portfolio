-- Specialty-based gate for plan creation at the DB level.
-- Mirrors the logic of getAllowedPrescriptionTabs in src/lib/doctor/prescription-access.ts.
-- Defense in depth: closes the bypass where builders save directly via Supabase client
-- without going through /api/prescricoes (which has TS-level gating).

-- Helper function: which plan_types a specialty allows.
-- Mantém o mesmo mapping que PRESCRIPTION_ACCESS no TS:
--   nutricionista     → nutrition
--   personal_trainer  → workout
--   medico            → nutrition + workout
--   fisioterapeuta    → workout
--   psicologo         → nada
--   null/desconhecido → general (permissivo) — admin, doctor sem specialty, etc.
CREATE OR REPLACE FUNCTION public.specialty_allows_plan_type(p_specialty text, p_plan_type text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT CASE
    WHEN p_specialty IS NULL THEN true
    WHEN p_specialty = 'nutricionista' THEN p_plan_type = 'nutrition'
    WHEN p_specialty = 'personal_trainer' THEN p_plan_type = 'workout'
    WHEN p_specialty = 'medico' THEN p_plan_type IN ('nutrition', 'workout')
    WHEN p_specialty = 'fisioterapeuta' THEN p_plan_type = 'workout'
    WHEN p_specialty = 'psicologo' THEN false
    ELSE true
  END;
$$;

GRANT EXECUTE ON FUNCTION public.specialty_allows_plan_type(text, text) TO authenticated, anon;

-- nutrition_plans: gate restritivo no INSERT.
-- Subquery puxa specialty do doctor referenciado em doctor_id.
-- Se doctor_id NULL (caso admin), specialty fica null → general → permitido.
DROP POLICY IF EXISTS "nutrition_plans_specialty_gate" ON public.nutrition_plans;
CREATE POLICY "nutrition_plans_specialty_gate" ON public.nutrition_plans
  AS RESTRICTIVE
  FOR INSERT
  WITH CHECK (
    public.specialty_allows_plan_type(
      (SELECT specialty FROM public.doctors WHERE id = doctor_id),
      'nutrition'
    )
  );

-- workout_plans: gate restritivo no INSERT.
DROP POLICY IF EXISTS "workout_plans_specialty_gate" ON public.workout_plans;
CREATE POLICY "workout_plans_specialty_gate" ON public.workout_plans
  AS RESTRICTIVE
  FOR INSERT
  WITH CHECK (
    public.specialty_allows_plan_type(
      (SELECT specialty FROM public.doctors WHERE id = created_by),
      'workout'
    )
  );

-- Comentários de documentação.
COMMENT ON FUNCTION public.specialty_allows_plan_type(text, text) IS
  'Espelha PRESCRIPTION_ACCESS de src/lib/doctor/prescription-access.ts. Atualizar AMBOS os locais quando adicionar especialidade nova.';
COMMENT ON POLICY "nutrition_plans_specialty_gate" ON public.nutrition_plans IS
  'Defense in depth: bloqueia INSERT por especialidade no DB layer (UI/API gates já existem em /prescricoes).';
COMMENT ON POLICY "workout_plans_specialty_gate" ON public.workout_plans IS
  'Defense in depth: bloqueia INSERT por especialidade no DB layer (UI/API gates já existem em /prescricoes).';
