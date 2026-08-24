-- A2.6 do review Tema A — fix de FKs que bloqueariam hard-delete LGPD
-- em casos edge (profile que era admin/doctor e pediu exclusão).
--
-- Identificadas via query em docs/SQL-CHECKS.md:
-- 5 FKs estavam como NO ACTION ou RESTRICT, travando o cron de hard-delete
-- (api/cron/delete-accounts via deleteSoftDeletedAccounts).
--
-- Política: SET NULL é mais seguro que NO ACTION/RESTRICT para LGPD —
-- preserva o registro histórico (audit/knowledge) com ator anonimizado em
-- vez de bloquear a exclusão do titular dos dados.

-- 1. agent_knowledge.validated_by — admin que validou knowledge base
--    Hoje NO ACTION → trocar pra SET NULL (knowledge fica como "validador anônimo")
ALTER TABLE public.agent_knowledge
  DROP CONSTRAINT IF EXISTS agent_knowledge_validated_by_fkey,
  ADD CONSTRAINT agent_knowledge_validated_by_fkey
    FOREIGN KEY (validated_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 2. subscription_events.actor_profile_id — admin que mudou tier manualmente
--    Hoje NO ACTION → trocar pra SET NULL (audit preservado, ator anonimizado)
ALTER TABLE public.subscription_events
  DROP CONSTRAINT IF EXISTS subscription_events_actor_profile_id_fkey,
  ADD CONSTRAINT subscription_events_actor_profile_id_fkey
    FOREIGN KEY (actor_profile_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 3. workout_plans.created_by — profile (admin/doctor) que criou plano
--    Hoje NO ACTION → trocar pra SET NULL
ALTER TABLE public.workout_plans
  DROP CONSTRAINT IF EXISTS workout_plans_created_by_fkey,
  ADD CONSTRAINT workout_plans_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 4. body_compositions.recorded_by — doctor que registrou composição corporal
--    Hoje RESTRICT → trocar pra SET NULL
ALTER TABLE public.body_compositions
  DROP CONSTRAINT IF EXISTS body_compositions_recorded_by_fkey,
  ADD CONSTRAINT body_compositions_recorded_by_fkey
    FOREIGN KEY (recorded_by) REFERENCES public.doctors(id) ON DELETE SET NULL;

-- 5. nutrition_plans.doctor_id — doctor que prescreveu o plano
--    Hoje RESTRICT → trocar pra SET NULL (plano permanece com paciente,
--    sem ator. Plano órfão pode aparecer em /admin pra reatribuir)
ALTER TABLE public.nutrition_plans
  DROP CONSTRAINT IF EXISTS nutrition_plans_doctor_id_fkey,
  ADD CONSTRAINT nutrition_plans_doctor_id_fkey
    FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE SET NULL;

COMMENT ON CONSTRAINT agent_knowledge_validated_by_fkey ON public.agent_knowledge IS
  'LGPD-friendly: ON DELETE SET NULL preserva audit do knowledge mesmo após exclusão do validador.';
