-- Revenue split — specialist earnings + monthly payouts.
-- Cada subscription PAGA gera 1 row em specialist_earnings.
-- Mensalmente, admin (ou cron) agrega earnings em specialist_payouts.

-- 1. Earnings (1 por payment de subscription com specialist atribuído)
CREATE TABLE IF NOT EXISTS public.specialist_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  patient_id uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  source_type text NOT NULL CHECK (source_type IN ('subscription_pro', 'subscription_master', 'consultation')),
  source_payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  source_assignment_id uuid REFERENCES public.specialist_assignments(id) ON DELETE SET NULL,
  -- Valores em cents — int evita float drift
  gross_amount_cents int NOT NULL CHECK (gross_amount_cents >= 0),
  apex_amount_cents int NOT NULL CHECK (apex_amount_cents >= 0),
  specialist_amount_cents int NOT NULL CHECK (specialist_amount_cents >= 0),
  -- Reserva (5%) deduzida do valor do specialist e liberada após X dias sem dispute.
  -- v1: simplificação — todo specialist_amount é pago integralmente no payout do mês.
  reserve_amount_cents int NOT NULL DEFAULT 0,
  earned_at timestamptz NOT NULL DEFAULT now(),
  -- Quando vira parte de um payout, é populado
  payout_id uuid REFERENCES public.specialist_payouts(id) ON DELETE SET NULL,
  paid_out_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS specialist_earnings_doctor_unpaid_idx
  ON public.specialist_earnings (doctor_id, earned_at DESC)
  WHERE payout_id IS NULL;

CREATE INDEX IF NOT EXISTS specialist_earnings_payout_idx
  ON public.specialist_earnings (payout_id)
  WHERE payout_id IS NOT NULL;

-- Idempotência: evita dupla cobrança quando webhook re-entrega.
CREATE UNIQUE INDEX IF NOT EXISTS specialist_earnings_unique_per_payment_idx
  ON public.specialist_earnings (source_payment_id)
  WHERE source_payment_id IS NOT NULL;

-- 2. Payouts (agregação mensal por doctor)
CREATE TABLE IF NOT EXISTS public.specialist_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  total_gross_cents int NOT NULL CHECK (total_gross_cents >= 0),
  total_apex_cents int NOT NULL CHECK (total_apex_cents >= 0),
  total_specialist_cents int NOT NULL CHECK (total_specialist_cents >= 0),
  earnings_count int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'paid', 'failed', 'cancelled')),
  scheduled_for timestamptz, -- quando vai pagar (default day 5 do próximo mês)
  paid_at timestamptz,
  pix_key text,
  pix_key_type text CHECK (pix_key_type IN ('cpf', 'cnpj', 'email', 'phone', 'random')),
  receipt_url text, -- comprovante upload manual
  failure_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS specialist_payouts_doctor_period_idx
  ON public.specialist_payouts (doctor_id, period_end DESC);

CREATE INDEX IF NOT EXISTS specialist_payouts_pending_idx
  ON public.specialist_payouts (scheduled_for, status)
  WHERE status IN ('pending', 'processing');

-- Não permite 2 payouts pro mesmo doctor + período
CREATE UNIQUE INDEX IF NOT EXISTS specialist_payouts_unique_period_idx
  ON public.specialist_payouts (doctor_id, period_start, period_end);

-- 3. PIX key no doctor (admin/owner manage)
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS payout_pix_key text,
  ADD COLUMN IF NOT EXISTS payout_pix_key_type text
    CHECK (payout_pix_key_type IN ('cpf', 'cnpj', 'email', 'phone', 'random'));

-- 4. RLS — doctor lê seus próprios earnings + payouts; admin manage
ALTER TABLE public.specialist_earnings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor reads own earnings" ON public.specialist_earnings;
CREATE POLICY "doctor reads own earnings" ON public.specialist_earnings
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "admin manages earnings" ON public.specialist_earnings;
CREATE POLICY "admin manages earnings" ON public.specialist_earnings
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));

ALTER TABLE public.specialist_payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doctor reads own payouts" ON public.specialist_payouts;
CREATE POLICY "doctor reads own payouts" ON public.specialist_payouts
  FOR SELECT USING (doctor_id IN (
    SELECT id FROM public.doctors WHERE profile_id IN (
      SELECT id FROM public.profiles WHERE user_id = auth.uid()
    )
  ));

DROP POLICY IF EXISTS "admin manages payouts" ON public.specialist_payouts;
CREATE POLICY "admin manages payouts" ON public.specialist_payouts
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));
