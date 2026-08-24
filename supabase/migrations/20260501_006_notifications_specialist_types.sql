-- Expandir notifications_type_check + target_type_check pra suportar
-- notificações de novo paciente atribuído (Pro auto-match + Master selection).
-- Recipient = profile do especialista. Actor = profile do paciente.

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'follow',
    'like',
    'comment',
    'new_pro_patient',
    'new_master_patient'
  ));

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_target_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_target_type_check
  CHECK (target_type IN (
    'workout_completion',
    'patient',
    'specialist_assignment'
  ));
