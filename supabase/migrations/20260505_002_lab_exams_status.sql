-- supabase/migrations/20260505_002_lab_exams_status.sql
-- Adiciona flag de status para distinguir exames agendados vs realizados.
-- Sem isso, "Próximos Checkpoints" não consegue distinguir.

ALTER TABLE public.lab_exams
  ADD COLUMN IF NOT EXISTS status text
    CHECK (status IN ('scheduled','completed','cancelled'));

-- Backfill: rows existentes (todos com results já registrados) viram 'completed'
UPDATE public.lab_exams SET status = 'completed' WHERE status IS NULL;

ALTER TABLE public.lab_exams ALTER COLUMN status SET NOT NULL;
ALTER TABLE public.lab_exams ALTER COLUMN status SET DEFAULT 'completed';

CREATE INDEX IF NOT EXISTS lab_exams_patient_status_date_idx
  ON public.lab_exams (patient_id, status, exam_date);
