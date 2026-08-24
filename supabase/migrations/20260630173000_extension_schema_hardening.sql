-- Keep third-party extension objects out of the application-owned public schema.
CREATE SCHEMA IF NOT EXISTS extensions;

ALTER EXTENSION pg_trgm SET SCHEMA extensions;
ALTER EXTENSION unaccent SET SCHEMA extensions;
ALTER EXTENSION vector SET SCHEMA extensions;

GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;

-- These SQL functions resolve extension operators/functions while executing.
ALTER FUNCTION public.taco_reference_search(text, integer)
  SET search_path = public, extensions, pg_temp;

ALTER FUNCTION public.match_apex_knowledge(extensions.vector, double precision, integer)
  SET search_path = public, extensions, pg_temp;
