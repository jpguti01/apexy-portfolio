-- Permite nutrition_plans sem doctor_id (planos gerados por IA não têm médico associado).
ALTER TABLE public.nutrition_plans ALTER COLUMN doctor_id DROP NOT NULL;
