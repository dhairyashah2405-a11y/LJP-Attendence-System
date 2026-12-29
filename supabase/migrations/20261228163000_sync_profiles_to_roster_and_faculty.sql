-- Automatically sync new Supabase Auth users into class_roster (and faculty when promoted)
-- so the Admin Panel immediately sees all registered students and faculty.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_name text;
  v_avatar text;
  v_email text;
  v_roll text;
  v_enroll text;
  v_dept text;
BEGIN
  v_email := LOWER(COALESCE(NEW.email, ''));
  v_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(v_email, '@', 1),
    'Student'
  );
  v_avatar := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'avatar_url'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'picture'), ''),
    ''
  );
  v_roll := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'roll_no'), ''), '');
  v_enroll := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'enrollment_no'), ''), '');
  v_dept := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'department'), ''), 'Information Technology');

  INSERT INTO public.profiles (
    id, email, name, role, roll_no, enrollment_no, department, avatar_url
  )
  VALUES (
    NEW.id, v_email, v_name, 'STUDENT', v_roll, v_enroll, v_dept, v_avatar
  )
  ON CONFLICT (id) DO NOTHING;

  -- Also ensure student appears in class_roster for Admin & Faculty panels
  IF v_email <> '' AND NOT EXISTS (
    SELECT 1 FROM public.class_roster WHERE LOWER(email) = v_email
  ) THEN
    INSERT INTO public.class_roster (
      id, roll_no, enrollment_no, name, department, semester, email, parent_email, parent_phone, status, attendance_rate
    )
    VALUES (
      NEW.id::text,
      COALESCE(NULLIF(v_roll, ''), 'NEW-' || substr(NEW.id::text, 1, 6)),
      COALESCE(NULLIF(v_enroll, ''), '000000000000'),
      v_name,
      v_dept,
      'Sem 5',
      v_email,
      '',
      '',
      'PRESENT',
      0
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- Sync promoted FACULTY profiles into public.faculty automatically
CREATE OR REPLACE FUNCTION public.sync_profile_role_to_faculty()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NEW.role = 'FACULTY' AND (OLD.role IS DISTINCT FROM 'FACULTY') THEN
    INSERT INTO public.faculty (id, name, email, designation, department, phone, subjects, sessions_count)
    VALUES (
      NEW.id::text,
      COALESCE(NULLIF(NEW.name, ''), split_part(COALESCE(NEW.email, ''), '@', 1)),
      LOWER(COALESCE(NEW.email, '')),
      'Assistant Professor',
      COALESCE(NULLIF(NEW.department, ''), 'Information Technology'),
      '',
      '{}',
      0
    )
    ON CONFLICT (email) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_role_sync_faculty ON public.profiles;
CREATE TRIGGER on_profile_role_sync_faculty
  AFTER UPDATE OF role ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_role_to_faculty();

-- Backfill existing STUDENT profiles into class_roster if missing
INSERT INTO public.class_roster (
  id, roll_no, enrollment_no, name, department, semester, email, parent_email, parent_phone, status, attendance_rate
)
SELECT
  p.id::text,
  COALESCE(NULLIF(p.roll_no, ''), 'NEW-' || substr(p.id::text, 1, 6)),
  COALESCE(NULLIF(p.enrollment_no, ''), '000000000000'),
  COALESCE(NULLIF(p.name, ''), split_part(COALESCE(p.email, ''), '@', 1)),
  COALESCE(NULLIF(p.department, ''), 'Information Technology'),
  'Sem 5',
  LOWER(p.email),
  COALESCE(p.parent_email, ''),
  '',
  'PRESENT',
  0
FROM public.profiles p
WHERE p.role = 'STUDENT'
  AND COALESCE(p.email, '') <> ''
  AND NOT EXISTS (
    SELECT 1 FROM public.class_roster cr WHERE LOWER(cr.email) = LOWER(p.email)
  )
ON CONFLICT (id) DO NOTHING;
