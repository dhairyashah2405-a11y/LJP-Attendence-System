-- Track live login status & timestamps on public.profiles and expose a Student+Faculty view

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_logout_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_logged_in boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.sync_login_activity_to_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NEW.event_type IN ('LOGIN', 'SIGNUP') THEN
    UPDATE public.profiles
    SET
      last_login_at = NEW.created_at,
      is_logged_in = true
    WHERE id = NEW.user_id;
  ELSIF NEW.event_type = 'LOGOUT' THEN
    UPDATE public.profiles
    SET
      last_logout_at = NEW.created_at,
      is_logged_in = false
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_login_activity_to_profile ON public.login_activity;
CREATE TRIGGER trg_sync_login_activity_to_profile
  AFTER INSERT ON public.login_activity
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_login_activity_to_profile();

-- Backfill from existing login_activity rows
UPDATE public.profiles p
SET
  last_login_at = latest.last_in,
  last_logout_at = latest.last_out,
  is_logged_in = COALESCE(latest.latest_event IN ('LOGIN', 'SIGNUP'), false)
FROM (
  SELECT DISTINCT ON (user_id)
    user_id,
    event_type AS latest_event,
    MAX(created_at) FILTER (WHERE event_type IN ('LOGIN', 'SIGNUP')) OVER (PARTITION BY user_id) AS last_in,
    MAX(created_at) FILTER (WHERE event_type = 'LOGOUT') OVER (PARTITION BY user_id) AS last_out
  FROM public.login_activity
  ORDER BY user_id, created_at DESC
) latest
WHERE p.id = latest.user_id;

-- Clean database view for Admin: all Students & Faculty with login status
CREATE OR REPLACE VIEW public.logged_in_students_and_faculty AS
SELECT
  id,
  name,
  email,
  role,
  department,
  roll_no,
  enrollment_no,
  is_logged_in,
  last_login_at,
  last_logout_at,
  created_at
FROM public.profiles
WHERE role IN ('STUDENT', 'FACULTY')
ORDER BY last_login_at DESC NULLS LAST, created_at DESC;

GRANT SELECT ON public.logged_in_students_and_faculty TO authenticated;
