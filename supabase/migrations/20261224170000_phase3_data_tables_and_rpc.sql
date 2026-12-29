-- Phase 3: Data tables (faculty, faculty_punch_ins, assignments, parent_notifications, admin_settings),
-- schema compatibility columns, atomic attendance save RPC, and attendance calculation.

-- 1. Non-destructive schema compatibility columns on existing tables
ALTER TABLE public.class_roster
  ADD COLUMN IF NOT EXISTS parent_phone text NOT NULL DEFAULT '';

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Academic';

ALTER TABLE public.announcements
  ALTER COLUMN author SET DEFAULT 'Academic Office';

-- 2. Faculty table
CREATE TABLE IF NOT EXISTS public.faculty (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  designation text NOT NULL DEFAULT 'Assistant Professor',
  department text NOT NULL DEFAULT 'Information Technology',
  phone text NOT NULL DEFAULT '',
  subjects text[] NOT NULL DEFAULT '{}',
  sessions_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Strict faculty select" ON public.faculty;
CREATE POLICY "Strict faculty select"
  ON public.faculty
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Strict faculty admin write" ON public.faculty;
CREATE POLICY "Strict faculty admin write"
  ON public.faculty
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Faculty Punch-Ins table
CREATE TABLE IF NOT EXISTS public.faculty_punch_ins (
  id text PRIMARY KEY,
  faculty_id text NOT NULL DEFAULT '',
  faculty_name text NOT NULL,
  faculty_email text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT 'Information Technology',
  type text NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now(),
  confidence numeric(5,2) NOT NULL DEFAULT 98.0,
  location text NOT NULL DEFAULT 'LJ Polytechnic Campus',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS faculty_punch_ins_email_idx ON public.faculty_punch_ins(faculty_email);

ALTER TABLE public.faculty_punch_ins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Strict punch_ins select" ON public.faculty_punch_ins;
CREATE POLICY "Strict punch_ins select"
  ON public.faculty_punch_ins
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (public.is_faculty() AND LOWER(faculty_email) = public.current_user_email())
  );

DROP POLICY IF EXISTS "Strict punch_ins insert" ON public.faculty_punch_ins;
CREATE POLICY "Strict punch_ins insert"
  ON public.faculty_punch_ins
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (public.is_faculty() AND LOWER(faculty_email) = public.current_user_email())
  );

DROP POLICY IF EXISTS "Strict punch_ins admin delete" ON public.faculty_punch_ins;
CREATE POLICY "Strict punch_ins admin delete"
  ON public.faculty_punch_ins
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 4. Assignments table
CREATE TABLE IF NOT EXISTS public.assignments (
  id text PRIMARY KEY,
  title text NOT NULL,
  subject text NOT NULL,
  code text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT 'Information Technology',
  due_date text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'ACTIVE',
  faculty_name text NOT NULL DEFAULT '',
  faculty_email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Strict assignments select" ON public.assignments;
CREATE POLICY "Strict assignments select"
  ON public.assignments
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_faculty()
    OR public.is_librarian()
    OR (public.current_user_role() = 'STUDENT' AND department = public.current_user_department())
    OR (
      public.is_parent()
      AND EXISTS (
        SELECT 1 FROM public.class_roster cr
        WHERE LOWER(cr.parent_email) = public.current_user_email()
          AND cr.department = assignments.department
      )
    )
  );

DROP POLICY IF EXISTS "Strict assignments write" ON public.assignments;
CREATE POLICY "Strict assignments write"
  ON public.assignments
  FOR ALL
  TO authenticated
  USING (public.is_admin() OR public.is_faculty())
  WITH CHECK (public.is_admin() OR public.is_faculty());

-- 5. Parent Notifications table
CREATE TABLE IF NOT EXISTS public.parent_notifications (
  id text PRIMARY KEY,
  student_id text NOT NULL DEFAULT '',
  student_name text NOT NULL DEFAULT '',
  roll_no text NOT NULL DEFAULT '',
  parent_email text NOT NULL DEFAULT '',
  sender_name text NOT NULL DEFAULT '',
  sender_role text NOT NULL DEFAULT 'FACULTY',
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'INFO',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS parent_notifications_parent_email_idx ON public.parent_notifications(parent_email);

ALTER TABLE public.parent_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Strict parent_notifications select" ON public.parent_notifications;
CREATE POLICY "Strict parent_notifications select"
  ON public.parent_notifications
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_faculty()
    OR (public.is_parent() AND LOWER(parent_email) = public.current_user_email())
    OR (
      public.current_user_role() = 'STUDENT'
      AND (
        student_id = (SELECT auth.uid())::text
        OR (public.current_user_roll_no() <> '' AND roll_no = public.current_user_roll_no())
      )
    )
  );

DROP POLICY IF EXISTS "Strict parent_notifications insert" ON public.parent_notifications;
CREATE POLICY "Strict parent_notifications insert"
  ON public.parent_notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() OR public.is_faculty());

DROP POLICY IF EXISTS "Strict parent_notifications update" ON public.parent_notifications;
CREATE POLICY "Strict parent_notifications update"
  ON public.parent_notifications
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (public.is_parent() AND LOWER(parent_email) = public.current_user_email())
  );

DROP POLICY IF EXISTS "Strict parent_notifications admin delete" ON public.parent_notifications;
CREATE POLICY "Strict parent_notifications admin delete"
  ON public.parent_notifications
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 6. Admin Settings table
CREATE TABLE IF NOT EXISTS public.admin_settings (
  id text PRIMARY KEY DEFAULT 'global',
  min_attendance_threshold integer NOT NULL DEFAULT 75,
  geo_fence_radius integer NOT NULL DEFAULT 50,
  qr_refresh_rate integer NOT NULL DEFAULT 15,
  institute_name text NOT NULL DEFAULT 'L.J. Polytechnic (LJP)',
  academic_year text NOT NULL DEFAULT '2026-2027',
  semester text NOT NULL DEFAULT 'Odd (Sem 5)',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.admin_settings (id) VALUES ('global')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Strict admin_settings select" ON public.admin_settings;
CREATE POLICY "Strict admin_settings select"
  ON public.admin_settings
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Strict admin_settings write" ON public.admin_settings;
CREATE POLICY "Strict admin_settings write"
  ON public.admin_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. Atomic RPC: Save attendance session AND its records together in one transaction
CREATE OR REPLACE FUNCTION public.save_attendance_session_with_records(
  p_session jsonb,
  p_records jsonb DEFAULT '[]'::jsonb
)
RETURNS public.attendance_sessions
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, auth
AS $$
DECLARE
  v_session public.attendance_sessions;
  v_rec jsonb;
  v_present_count integer := 0;
  v_absent_count integer := 0;
  v_total integer := 0;
  v_percentage numeric(5,2) := 0;
BEGIN
  -- Compute counts from records when provided
  IF jsonb_typeof(p_records) = 'array' AND jsonb_array_length(p_records) > 0 THEN
    SELECT
      COUNT(*) FILTER (WHERE UPPER(COALESCE(elem ->> 'status', 'ABSENT')) IN ('PRESENT', 'LATE')),
      COUNT(*) FILTER (WHERE UPPER(COALESCE(elem ->> 'status', 'ABSENT')) = 'ABSENT'),
      COUNT(*)
    INTO v_present_count, v_absent_count, v_total
    FROM jsonb_array_elements(p_records) AS elem;
  ELSE
    v_present_count := COALESCE((p_session ->> 'present_count')::integer, 0);
    v_absent_count := COALESCE((p_session ->> 'absent_count')::integer, 0);
    v_total := COALESCE((p_session ->> 'total')::integer, 0);
  END IF;

  IF v_total > 0 THEN
    v_percentage := ROUND((v_present_count::numeric / v_total::numeric) * 100.0, 2);
  ELSE
    v_percentage := COALESCE((p_session ->> 'percentage')::numeric, 0);
  END IF;

  INSERT INTO public.attendance_sessions (
    id,
    date,
    subject,
    code,
    taken_by,
    present_count,
    absent_count,
    total,
    percentage
  )
  VALUES (
    p_session ->> 'id',
    COALESCE(NULLIF(p_session ->> 'date', '')::date, CURRENT_DATE),
    p_session ->> 'subject',
    p_session ->> 'code',
    p_session ->> 'taken_by',
    v_present_count,
    v_absent_count,
    v_total,
    v_percentage
  )
  RETURNING * INTO v_session;

  IF jsonb_typeof(p_records) = 'array' AND jsonb_array_length(p_records) > 0 THEN
    INSERT INTO public.attendance_records (
      id,
      session_id,
      student_id,
      student_name,
      roll_no,
      status
    )
    SELECT
      COALESCE(NULLIF(elem ->> 'id', ''), 'rec_' || v_session.id || '_' || COALESCE(elem ->> 'student_id', gen_random_uuid()::text)),
      v_session.id,
      elem ->> 'student_id',
      elem ->> 'student_name',
      elem ->> 'roll_no',
      UPPER(COALESCE(elem ->> 'status', 'PRESENT'))
    FROM jsonb_array_elements(p_records) AS elem;
  END IF;

  RETURN v_session;
END;
$$;
