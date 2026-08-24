-- Master Duo can generate more than one earning from the same subscription payment:
-- one audited earning per specialist assignment. Keep webhook idempotency by
-- making the assignment part of the unique key when it exists.

DROP INDEX IF EXISTS public.specialist_earnings_unique_per_payment_idx;

CREATE UNIQUE INDEX IF NOT EXISTS specialist_earnings_unique_per_payment_assignment_idx
  ON public.specialist_earnings (source_payment_id, source_assignment_id)
  WHERE source_payment_id IS NOT NULL
    AND source_assignment_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS specialist_earnings_unique_per_payment_no_assignment_idx
  ON public.specialist_earnings (source_payment_id)
  WHERE source_payment_id IS NOT NULL
    AND source_assignment_id IS NULL;
