-- Fase 3B: review request flow + doctor specialty percentile

-- 1. appointments: token único pra paciente avaliar via link
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS review_request_token uuid,
  ADD COLUMN IF NOT EXISTS review_request_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_request_expires_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS appointments_review_token_idx
  ON public.appointments (review_request_token)
  WHERE review_request_token IS NOT NULL;

-- 2. Materialized view de percentile por especialidade.
--    Bayesian smoothing leve: combina stars do doctor com média global da especialidade,
--    pesando pelo número de reviews. Evita doctors com 5 reviews 5★ aparecerem acima
--    de doctors com 200 reviews 4.9★.
DROP MATERIALIZED VIEW IF EXISTS public.doctor_specialty_percentile CASCADE;

CREATE MATERIALIZED VIEW public.doctor_specialty_percentile AS
WITH doctor_stats AS (
  SELECT
    d.id AS doctor_id,
    d.specialty,
    COUNT(r.id) FILTER (WHERE r.status = 'visible')::int AS review_count,
    AVG(r.stars) FILTER (WHERE r.status = 'visible')::numeric(3,2) AS avg_stars
  FROM public.doctors d
  LEFT JOIN public.doctor_reviews r ON r.doctor_id = d.id
  GROUP BY d.id, d.specialty
),
specialty_avg AS (
  SELECT
    specialty,
    AVG(avg_stars)::numeric(3,2) AS specialty_avg_stars,
    COUNT(*) FILTER (WHERE review_count >= 5)::int AS doctors_in_specialty
  FROM doctor_stats
  WHERE specialty IS NOT NULL
  GROUP BY specialty
),
ranked AS (
  SELECT
    ds.doctor_id,
    ds.specialty,
    ds.review_count,
    ds.avg_stars,
    sa.specialty_avg_stars,
    sa.doctors_in_specialty,
    CASE
      WHEN ds.review_count >= 5 AND sa.specialty_avg_stars IS NOT NULL THEN
        ((ds.review_count * ds.avg_stars) + (5 * sa.specialty_avg_stars)) / (ds.review_count + 5)
      ELSE NULL
    END::numeric(4,3) AS bayesian_score,
    CASE
      WHEN ds.review_count >= 5 AND sa.doctors_in_specialty > 0 THEN
        PERCENT_RANK() OVER (
          PARTITION BY ds.specialty
          ORDER BY ((ds.review_count * ds.avg_stars) + (5 * sa.specialty_avg_stars)) / (ds.review_count + 5)
        )
      ELSE NULL
    END AS percent_rank_raw
  FROM doctor_stats ds
  LEFT JOIN specialty_avg sa ON sa.specialty = ds.specialty
)
SELECT
  doctor_id,
  specialty,
  review_count,
  avg_stars,
  specialty_avg_stars,
  doctors_in_specialty,
  bayesian_score,
  CASE
    WHEN percent_rank_raw IS NULL THEN NULL
    ELSE ROUND((1 - percent_rank_raw) * 100)::int
  END AS top_percent
FROM ranked;

CREATE UNIQUE INDEX doctor_specialty_percentile_doctor_idx
  ON public.doctor_specialty_percentile (doctor_id);

CREATE OR REPLACE FUNCTION public.refresh_doctor_specialty_percentile()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.doctor_specialty_percentile;
$$;

GRANT SELECT ON public.doctor_specialty_percentile TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.refresh_doctor_specialty_percentile() TO service_role;
