-- Trust Layer M9 — Task 6
-- Estender CHECK constraints de `notifications` pra suportar upgrade de tier.
-- A função notifyTierChange (src/lib/trust/notify-tier-change.ts) insere:
--   type='trust_tier_upgrade', target_type='trust_tier', target_id=<bronze|silver|gold>
--
-- Idempotente: re-executa sem efeito colateral.

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'follow',
    'like',
    'comment',
    'new_pro_patient',
    'new_master_patient',
    'trust_tier_upgrade'
  ));

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_target_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_target_type_check
  CHECK (target_type IN (
    'workout_completion',
    'patient',
    'specialist_assignment',
    'trust_tier'
  ));
