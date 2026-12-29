-- Track user LOGIN, LOGOUT, and SIGNUP events in Supabase for the Admin Panel

CREATE TABLE IF NOT EXISTS public.login_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'STUDENT',
  event_type text NOT NULL CHECK (event_type IN ('LOGIN', 'LOGOUT', 'SIGNUP')),
  auth_method text NOT NULL DEFAULT 'EMAIL',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS login_activity_created_at_idx ON public.login_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS login_activity_user_id_idx ON public.login_activity(user_id);

ALTER TABLE public.login_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and owners read login_activity" ON public.login_activity;
CREATE POLICY "Admins and owners read login_activity"
  ON public.login_activity
  FOR SELECT
  TO authenticated
  USING (public.is_admin() OR (SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own login_activity" ON public.login_activity;
CREATE POLICY "Users insert own login_activity"
  ON public.login_activity
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

GRANT SELECT, INSERT ON public.login_activity TO authenticated;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.login_activity;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
