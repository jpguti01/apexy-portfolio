-- Smart Builder Fase 5 — contraindicações por paciente.
-- text[] permite filtrar picker quando algum exercício do catálogo tem
-- contraindicação que toca em uma das condições do paciente.
-- Idempotente.

ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS contraindications text[] DEFAULT '{}';

CREATE INDEX IF NOT EXISTS patients_contraindications_gin
  ON public.patients USING gin (contraindications);

COMMENT ON COLUMN public.patients.contraindications IS
  'Lista de condições médicas/lesões que contraindicam certos exercícios. Comparado contra exercise_library.contraindications via overlap.';
