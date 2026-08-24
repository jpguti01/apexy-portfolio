-- Waitlist pra placeholders "Em breve"
CREATE TABLE IF NOT EXISTS feature_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  feature_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, feature_key)
);

ALTER TABLE feature_waitlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS waitlist_select_own ON feature_waitlist;
CREATE POLICY waitlist_select_own ON feature_waitlist
  FOR SELECT USING (
    profile_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS waitlist_insert_own ON feature_waitlist;
CREATE POLICY waitlist_insert_own ON feature_waitlist
  FOR INSERT WITH CHECK (
    profile_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- RPC: lista sessões ativas do user atual
CREATE OR REPLACE FUNCTION list_my_sessions()
RETURNS TABLE (
  id uuid,
  created_at timestamptz,
  user_agent text,
  ip inet,
  is_current boolean
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  RETURN QUERY
  SELECT
    s.id,
    s.created_at,
    s.user_agent,
    s.ip,
    (s.id = (
      SELECT cur.id FROM auth.sessions cur
      WHERE cur.user_id = auth.uid()
      ORDER BY cur.updated_at DESC LIMIT 1
    )) AS is_current
  FROM auth.sessions s
  WHERE s.user_id = auth.uid()
  ORDER BY s.updated_at DESC;
END $$;

-- RPC: revoga uma sessão específica do user atual
CREATE OR REPLACE FUNCTION revoke_session(target_session_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  DELETE FROM auth.sessions
   WHERE id = target_session_id
     AND user_id = auth.uid();
  RETURN FOUND;
END $$;

-- RPC: revoga todas as sessões exceto a atual
CREATE OR REPLACE FUNCTION revoke_other_sessions()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE
  current_session uuid;
  deleted_count integer;
BEGIN
  SELECT id INTO current_session
    FROM auth.sessions
   WHERE user_id = auth.uid()
   ORDER BY updated_at DESC LIMIT 1;

  DELETE FROM auth.sessions
   WHERE user_id = auth.uid()
     AND id <> current_session;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END $$;

GRANT EXECUTE ON FUNCTION list_my_sessions, revoke_session, revoke_other_sessions TO authenticated;
