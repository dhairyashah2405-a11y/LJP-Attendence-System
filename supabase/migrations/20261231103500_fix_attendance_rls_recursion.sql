-- Fix cross-table RLS recursion between attendance_sessions and attendance_records

CREATE OR REPLACE FUNCTION public.student_has_record_in_session(p_session_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.attendance_records ar
    WHERE ar.session_id = p_session_id
      AND (
        ar.student_id = (SELECT auth.uid())::text
        OR (public.current_user_roll_no() <> '' AND ar.roll_no = public.current_user_roll_no())
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.parent_has_record_in_session(p_session_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.attendance_records ar
    JOIN public.class_roster cr
      ON (cr.id = ar.student_id OR cr.roll_no = ar.roll_no)
    WHERE ar.session_id = p_session_id
      AND LOWER(cr.parent_email) = public.current_user_email()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_faculty_for_session(p_session_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.attendance_sessions s
    WHERE s.id = p_session_id
      AND (
        public.is_faculty_for_subject(s.subject, s.code)
        OR (public.current_user_name() <> '' AND LOWER(s.taken_by) = LOWER(public.current_user_name()))
      )
  );
$$;

DROP POLICY IF EXISTS "Strict sessions select" ON public.attendance_sessions;
CREATE POLICY "Strict sessions select"
  ON public.attendance_sessions
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_faculty()
      AND (
        public.is_faculty_for_subject(subject, code)
        OR (public.current_user_name() <> '' AND LOWER(taken_by) = LOWER(public.current_user_name()))
      )
    )
    OR (
      public.current_user_role() = 'STUDENT'
      AND (
        public.student_has_record_in_session(attendance_sessions.id)
        OR EXISTS (
          SELECT 1 FROM public.subjects s
          WHERE (s.code = attendance_sessions.code OR LOWER(s.name) = LOWER(attendance_sessions.subject))
            AND s.department = public.current_user_department()
        )
      )
    )
    OR (
      public.is_parent()
      AND public.parent_has_record_in_session(attendance_sessions.id)
    )
  );

DROP POLICY IF EXISTS "Strict records select" ON public.attendance_records;
CREATE POLICY "Strict records select"
  ON public.attendance_records
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.current_user_role() = 'STUDENT'
      AND (
        student_id = (SELECT auth.uid())::text
        OR (public.current_user_roll_no() <> '' AND roll_no = public.current_user_roll_no())
      )
    )
    OR (
      public.is_parent()
      AND EXISTS (
        SELECT 1 FROM public.class_roster cr
        WHERE LOWER(cr.parent_email) = public.current_user_email()
          AND (cr.id = attendance_records.student_id OR cr.roll_no = attendance_records.roll_no)
      )
    )
    OR (
      public.is_faculty()
      AND public.is_faculty_for_session(attendance_records.session_id)
    )
  );

DROP POLICY IF EXISTS "Strict records insert" ON public.attendance_records;
CREATE POLICY "Strict records insert"
  ON public.attendance_records
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_faculty()
      AND public.is_faculty_for_session(attendance_records.session_id)
    )
    OR (
      public.current_user_role() = 'STUDENT'
      AND student_id = (SELECT auth.uid())::text
    )
  );

DROP POLICY IF EXISTS "Strict records faculty update" ON public.attendance_records;
CREATE POLICY "Strict records faculty update"
  ON public.attendance_records
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_faculty()
      AND public.is_faculty_for_session(attendance_records.session_id)
    )
  );

GRANT EXECUTE ON FUNCTION public.student_has_record_in_session(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.parent_has_record_in_session(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_faculty_for_session(text) TO authenticated;
