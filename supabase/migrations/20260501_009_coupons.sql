-- Sistema de cupons promocionais.
-- Admin cria, paciente/nutri aplica no checkout, redução de preço.
-- Validação inclui: ativo, não expirado, usos restantes, tier compatível,
-- billing_period compatível, paciente não usou ainda (per_user_limit).

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount')),
  -- percentage: 0-100. fixed_amount: cents.
  discount_value numeric NOT NULL CHECK (discount_value > 0),
  -- Tiers elegíveis pra aplicar (default ambos)
  applies_to_tiers text[] NOT NULL DEFAULT ARRAY['pro', 'master']::text[],
  -- Audiência (paciente, nutri, ou ambos)
  applies_to_audience text[] NOT NULL DEFAULT ARRAY['patient', 'doctor']::text[],
  -- Restringe a billing_period específico (null = ambos)
  applies_to_billing_period text CHECK (applies_to_billing_period IN ('monthly', 'yearly')),
  -- Quantos usos no total. null = ilimitado.
  max_uses int CHECK (max_uses IS NULL OR max_uses > 0),
  used_count int NOT NULL DEFAULT 0,
  -- Quantas vezes mesmo usuário pode usar. Default 1.
  per_user_limit int NOT NULL DEFAULT 1 CHECK (per_user_limit > 0),
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS coupons_active_idx
  ON public.coupons (code)
  WHERE active = true;

-- Histórico de uso (1 row por aplicação bem-sucedida)
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  -- Tier/billing comprados (snapshot pra audit)
  tier text NOT NULL CHECK (tier IN ('pro', 'master')),
  billing_period text NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),
  audience text NOT NULL CHECK (audience IN ('patient', 'doctor')),
  -- Valores em cents
  gross_amount_cents int NOT NULL CHECK (gross_amount_cents >= 0),
  discount_amount_cents int NOT NULL CHECK (discount_amount_cents >= 0),
  final_amount_cents int NOT NULL CHECK (final_amount_cents >= 0),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS coupon_redemptions_coupon_idx
  ON public.coupon_redemptions (coupon_id, redeemed_at DESC);

CREATE INDEX IF NOT EXISTS coupon_redemptions_profile_idx
  ON public.coupon_redemptions (profile_id, coupon_id);

-- RLS
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

-- Coupons: ninguém lê livre. Validação roda via admin client server-side.
DROP POLICY IF EXISTS "admin manages coupons" ON public.coupons;
CREATE POLICY "admin manages coupons" ON public.coupons
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- Redemptions: user lê só os seus, admin manage tudo
DROP POLICY IF EXISTS "user reads own redemptions" ON public.coupon_redemptions;
CREATE POLICY "user reads own redemptions" ON public.coupon_redemptions
  FOR SELECT USING (profile_id IN (
    SELECT id FROM public.profiles WHERE user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "admin manages redemptions" ON public.coupon_redemptions;
CREATE POLICY "admin manages redemptions" ON public.coupon_redemptions
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- Trigger: incrementa coupons.used_count quando redemption é criado
CREATE OR REPLACE FUNCTION public.increment_coupon_usage()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.coupons SET used_count = used_count + 1, updated_at = now() WHERE id = NEW.coupon_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS coupon_increment_usage ON public.coupon_redemptions;
CREATE TRIGGER coupon_increment_usage
  AFTER INSERT ON public.coupon_redemptions
  FOR EACH ROW EXECUTE FUNCTION public.increment_coupon_usage();
