ALTER TABLE public.patients
  DROP CONSTRAINT IF EXISTS patients_nutrition_goal_check;

ALTER TABLE public.patients
  ADD CONSTRAINT patients_nutrition_goal_check
  CHECK (
    nutrition_goal IS NULL
    OR nutrition_goal IN (
      'cutting',
      'bulking',
      'maintenance',
      'recomposition',
      'food_reeducation'
    )
  );
