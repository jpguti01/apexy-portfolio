-- Finance operations v1: expenses + collection cadence preferences.
-- Gives doctors a real backend for monthly costs, net profit and payment reminders.

CREATE TABLE IF NOT EXISTS public.doctor_finance_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  category text NOT NULL DEFAULT 'operacao'
    CHECK (category IN ('operacao', 'marketing', 'impostos', 'equipe', 'equipamentos', 'software', 'outros')),
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  expense_date date NOT NULL DEFAULT current_date,
  recurrence text NOT NULL DEFAULT 'avulsa'
    CHECK (recurrence IN ('avulsa', 'mensal', 'anual')),
  status text NOT NULL DEFAULT 'paga'
    CHECK (status IN ('paga', 'planejada', 'cancelada')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS doctor_finance_expenses_doctor_date_idx
  ON public.doctor_finance_expenses (doctor_id, expense_date DESC);

CREATE INDEX IF NOT EXISTS doctor_finance_expenses_category_idx
  ON public.doctor_finance_expenses (doctor_id, category);

CREATE TABLE IF NOT EXISTS public.doctor_collection_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  rule_key text NOT NULL CHECK (rule_key IN ('before_due_3d', 'due_day', 'after_due_2d', 'after_due_7d')),
  enabled boolean NOT NULL DEFAULT true,
  channels text[] NOT NULL DEFAULT ARRAY['whatsapp', 'email']::text[],
  message_tone text NOT NULL DEFAULT 'educado'
    CHECK (message_tone IN ('educado', 'formal', 'casual')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doctor_id, rule_key)
);

CREATE INDEX IF NOT EXISTS doctor_collection_rules_doctor_idx
  ON public.doctor_collection_rules (doctor_id);

ALTER TABLE public.doctor_finance_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_collection_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor manages own finance expenses" ON public.doctor_finance_expenses;
CREATE POLICY "doctor manages own finance expenses" ON public.doctor_finance_expenses
  FOR ALL USING (
    doctor_id = public.get_my_doctor_id()
    OR public.get_my_role() = 'admin'
  )
  WITH CHECK (
    doctor_id = public.get_my_doctor_id()
    OR public.get_my_role() = 'admin'
  );

DROP POLICY IF EXISTS "doctor manages own collection rules" ON public.doctor_collection_rules;
CREATE POLICY "doctor manages own collection rules" ON public.doctor_collection_rules
  FOR ALL USING (
    doctor_id = public.get_my_doctor_id()
    OR public.get_my_role() = 'admin'
  )
  WITH CHECK (
    doctor_id = public.get_my_doctor_id()
    OR public.get_my_role() = 'admin'
  );

DROP TRIGGER IF EXISTS trg_doctor_finance_expenses_updated_at ON public.doctor_finance_expenses;
CREATE TRIGGER trg_doctor_finance_expenses_updated_at
  BEFORE UPDATE ON public.doctor_finance_expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_doctor_collection_rules_updated_at ON public.doctor_collection_rules;
CREATE TRIGGER trg_doctor_collection_rules_updated_at
  BEFORE UPDATE ON public.doctor_collection_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
