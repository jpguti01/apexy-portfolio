-- Atomic, server-only fixed-window limits for unauthenticated API surfaces.
CREATE TABLE IF NOT EXISTS public.api_rate_limit_windows (
  scope text NOT NULL,
  fingerprint_hash text NOT NULL,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL DEFAULT 1 CHECK (hits > 0),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (scope, fingerprint_hash, window_start)
);

CREATE INDEX IF NOT EXISTS api_rate_limit_windows_expires_at_idx
  ON public.api_rate_limit_windows (expires_at);

ALTER TABLE public.api_rate_limit_windows ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_api_rate_limit(
  p_scope text,
  p_fingerprint_hash text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS TABLE (allowed boolean, remaining integer, retry_after_seconds integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_window_start timestamptz;
  v_expires_at timestamptz;
  v_hits integer;
BEGIN
  IF length(trim(p_scope)) = 0 OR length(p_scope) > 100 THEN
    RAISE EXCEPTION 'invalid rate-limit scope';
  END IF;
  IF length(p_fingerprint_hash) < 32 OR length(p_fingerprint_hash) > 128 THEN
    RAISE EXCEPTION 'invalid rate-limit fingerprint';
  END IF;
  IF p_limit < 1 OR p_limit > 10000 OR p_window_seconds < 1 OR p_window_seconds > 604800 THEN
    RAISE EXCEPTION 'invalid rate-limit configuration';
  END IF;

  v_window_start := to_timestamp(
    floor(extract(epoch FROM clock_timestamp()) / p_window_seconds) * p_window_seconds
  );
  v_expires_at := v_window_start + make_interval(secs => p_window_seconds);

  INSERT INTO public.api_rate_limit_windows (
    scope, fingerprint_hash, window_start, hits, expires_at
  )
  VALUES (p_scope, p_fingerprint_hash, v_window_start, 1, v_expires_at)
  ON CONFLICT (scope, fingerprint_hash, window_start)
  DO UPDATE SET hits = public.api_rate_limit_windows.hits + 1
  RETURNING hits INTO v_hits;

  -- Keep storage bounded without requiring a separate cleanup service.
  DELETE FROM public.api_rate_limit_windows
  WHERE expires_at < clock_timestamp() - interval '1 day';

  RETURN QUERY SELECT
    v_hits <= p_limit,
    greatest(p_limit - v_hits, 0),
    greatest(ceil(extract(epoch FROM (v_expires_at - clock_timestamp())))::integer, 1);
END;
$$;

REVOKE ALL ON TABLE public.api_rate_limit_windows FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.consume_api_rate_limit(text, text, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_api_rate_limit(text, text, integer, integer)
  TO service_role;

COMMENT ON TABLE public.api_rate_limit_windows IS
  'Short-lived counters keyed by one-way request fingerprints; raw IP addresses are never stored.';
