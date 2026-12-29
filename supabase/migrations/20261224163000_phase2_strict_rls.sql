-- Phase 2: Strict Row Level Security (RLS) across all tables
-- Removes all "Public Read/Write" policies and enforces role-based access:
--   STUDENT: own data only
--   PARENT: child's data only
--   FACULTY: own subjects & department classes only
--   LIBRARIAN: read-only access to student directory, subjects & announcements
--   ADMIN: full access

-- 1. Add relational link columns (non-destructive) so RLS can match cleanly
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS parent_email text NOT NULL DEFAULT '';

ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS faculty_email text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS profiles_parent_email_idx ON public.profiles(parent_email);
CREATE INDEX IF NOT EXISTS class_roster_parent_email_idx ON public.class_roster(parent_email);
CREATE INDEX IF NOT EXISTS class_roster_email_idx ON public.class_roster(email);
CREATE INDEX IF NOT EXISTS class_roster_roll_no_idx ON public.class_roster(roll_no);
CREATE INDEX IF NOT EXISTS subjects_faculty_email_idx ON public.subjects(faculty_email);

-- 2. Security-definer helper functions (avoid recursive RLS lookups)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.profiles WHERE id = auth.uid()),
    'STUDENT'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT LOWER(
    COALESCE(
      (SELECT email FROM public.profiles WHERE id = auth.uid()),
      auth.jwt() ->> 'email',
      ''
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_name()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    (SELECT name FROM public.profiles WHERE id = auth.uid()),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_roll_no()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    (SELECT roll_no FROM public.profiles WHERE id = auth.uid()),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_department()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    (SELECT department FROM public.profiles WHERE id = auth.uid()),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.is_faculty()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.current_user_role() = 'FACULTY';
$$;

CREATE OR REPLACE FUNCTION public.is_parent()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.current_user_role() = 'PARENT';
$$;

CREATE OR REPLACE FUNCTION public.is_librarian()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.current_user_role() = 'LIBRARIAN';
$$;

CREATE OR REPLACE FUNCTION public.is_faculty_for_subject(p_subject text, p_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subjects s
    WHERE (
      LOWER(s.faculty_email) = public.current_user_email()
      OR (public.current_user_name() <> '' AND LOWER(s.faculty) = LOWER(public.current_user_name()))
    )
    AND (
      s.code = p_code
      OR LOWER(s.name) = LOWER(p_subject)
      OR LOWER(p_subject) LIKE '%' || LOWER(s.name) || '%'
    )
  );
$$;

-- 3. Drop all insecure "Public Read/Write" policies
DROP POLICY IF EXISTS "Public Read/Write Users" ON public.users;
DROP POLICY IF EXISTS "Public Read/Write Subjects" ON public.subjects;
DROP POLICY IF EXISTS "Public Read/Write Class Roster" ON public.class_roster;
DROP POLICY IF EXISTS "Public Read/Write Sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Public Read/Write Records" ON public.attendance_records;
DROP POLICY IF EXISTS "Public Read/Write Leaves" ON public.leaves;
DROP POLICY IF EXISTS "Public Read/Write Announcements" ON public.announcements;

-- 4. Strict RLS for public.profiles
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = id
    OR public.is_admin()
    OR (
      public.is_parent()
      AND LOWER(parent_email) = public.current_user_email()
    )
    OR (
      public.is_faculty()
      AND role = 'STUDENT'
      AND EXISTS (
        SELECT 1 FROM public.subjects s
        WHERE (
          LOWER(s.faculty_email) = public.current_user_email()
          OR (public.current_user_name() <> '' AND LOWER(s.faculty) = LOWER(public.current_user_name()))
        )
        AND s.department = profiles.department
      )
    )
  );

DROP POLICY IF EXISTS "Admin can insert profiles" ON public.profiles;
CREATE POLICY "Admin can insert profiles"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin can delete profiles" ON public.profiles;
CREATE POLICY "Admin can delete profiles"
  ON public.profiles
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 5. Strict RLS for public.users (legacy table)
DROP POLICY IF EXISTS "Strict users select" ON public.users;
CREATE POLICY "Strict users select"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR LOWER(email) = public.current_user_email()
    OR (public.is_parent() AND LOWER(parent_email) = public.current_user_email())
  );

DROP POLICY IF EXISTS "Strict users admin write" ON public.users;
CREATE POLICY "Strict users admin write"
  ON public.users
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. Strict RLS for public.subjects
DROP POLICY IF EXISTS "Strict subjects select" ON public.subjects;
CREATE POLICY "Strict subjects select"
  ON public.subjects
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_librarian()
    OR (
      public.is_faculty()
      AND (
        LOWER(faculty_email) = public.current_user_email()
        OR (public.current_user_name() <> '' AND LOWER(faculty) = LOWER(public.current_user_name()))
      )
    )
    OR (
      public.current_user_role() = 'STUDENT'
      AND department = public.current_user_department()
    )
    OR (
      public.is_parent()
      AND EXISTS (
        SELECT 1 FROM public.class_roster cr
        WHERE LOWER(cr.parent_email) = public.current_user_email()
          AND cr.department = subjects.department
      )
    )
  );

DROP POLICY IF EXISTS "Strict subjects admin write" ON public.subjects;
CREATE POLICY "Strict subjects admin write"
  ON public.subjects
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. Strict RLS for public.class_roster
DROP POLICY IF EXISTS "Strict roster select" ON public.class_roster;
CREATE POLICY "Strict roster select"
  ON public.class_roster
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_librarian()
    OR (
      public.current_user_role() = 'STUDENT'
      AND (
        LOWER(email) = public.current_user_email()
        OR (public.current_user_roll_no() <> '' AND roll_no = public.current_user_roll_no())
      )
    )
    OR (
      public.is_parent()
      AND LOWER(parent_email) = public.current_user_email()
    )
    OR (
      public.is_faculty()
      AND EXISTS (
        SELECT 1 FROM public.subjects s
        WHERE (
          LOWER(s.faculty_email) = public.current_user_email()
          OR (public.current_user_name() <> '' AND LOWER(s.faculty) = LOWER(public.current_user_name()))
        )
        AND s.department = class_roster.department
      )
    )
  );

DROP POLICY IF EXISTS "Strict roster faculty update" ON public.class_roster;
CREATE POLICY "Strict roster faculty update"
  ON public.class_roster
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_faculty()
      AND EXISTS (
        SELECT 1 FROM public.subjects s
        WHERE (
          LOWER(s.faculty_email) = public.current_user_email()
          OR (public.current_user_name() <> '' AND LOWER(s.faculty) = LOWER(public.current_user_name()))
        )
        AND s.department = class_roster.department
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_faculty()
      AND EXISTS (
        SELECT 1 FROM public.subjects s
        WHERE (
          LOWER(s.faculty_email) = public.current_user_email()
          OR (public.current_user_name() <> '' AND LOWER(s.faculty) = LOWER(public.current_user_name()))
        )
        AND s.department = class_roster.department
      )
    )
  );

DROP POLICY IF EXISTS "Strict roster admin insert" ON public.class_roster;
CREATE POLICY "Strict roster admin insert"
  ON public.class_roster
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Strict roster admin delete" ON public.class_roster;
CREATE POLICY "Strict roster admin delete"
  ON public.class_roster
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8. Strict RLS for public.attendance_sessions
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
        EXISTS (
          SELECT 1 FROM public.attendance_records ar
          WHERE ar.session_id = attendance_sessions.id
            AND (
              ar.student_id = (SELECT auth.uid())::text
              OR (public.current_user_roll_no() <> '' AND ar.roll_no = public.current_user_roll_no())
            )
        )
        OR EXISTS (
          SELECT 1 FROM public.subjects s
          WHERE (s.code = attendance_sessions.code OR LOWER(s.name) = LOWER(attendance_sessions.subject))
            AND s.department = public.current_user_department()
        )
      )
    )
    OR (
      public.is_parent()
      AND EXISTS (
        SELECT 1
        FROM public.attendance_records ar
        JOIN public.class_roster cr
          ON (cr.id = ar.student_id OR cr.roll_no = ar.roll_no)
        WHERE ar.session_id = attendance_sessions.id
          AND LOWER(cr.parent_email) = public.current_user_email()
      )
    )
  );

DROP POLICY IF EXISTS "Strict sessions faculty insert" ON public.attendance_sessions;
CREATE POLICY "Strict sessions faculty insert"
  ON public.attendance_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_faculty()
      AND (
        public.is_faculty_for_subject(subject, code)
        OR (public.current_user_name() <> '' AND LOWER(taken_by) = LOWER(public.current_user_name()))
      )
    )
  );

DROP POLICY IF EXISTS "Strict sessions faculty update" ON public.attendance_sessions;
CREATE POLICY "Strict sessions faculty update"
  ON public.attendance_sessions
  FOR UPDATE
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
  )
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_faculty()
      AND (
        public.is_faculty_for_subject(subject, code)
        OR (public.current_user_name() <> '' AND LOWER(taken_by) = LOWER(public.current_user_name()))
      )
    )
  );

DROP POLICY IF EXISTS "Strict sessions admin delete" ON public.attendance_sessions;
CREATE POLICY "Strict sessions admin delete"
  ON public.attendance_sessions
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 9. Strict RLS for public.attendance_records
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
      AND EXISTS (
        SELECT 1 FROM public.attendance_sessions s
        WHERE s.id = attendance_records.session_id
          AND (
            public.is_faculty_for_subject(s.subject, s.code)
            OR (public.current_user_name() <> '' AND LOWER(s.taken_by) = LOWER(public.current_user_name()))
          )
      )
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
      AND EXISTS (
        SELECT 1 FROM public.attendance_sessions s
        WHERE s.id = attendance_records.session_id
          AND (
            public.is_faculty_for_subject(s.subject, s.code)
            OR (public.current_user_name() <> '' AND LOWER(s.taken_by) = LOWER(public.current_user_name()))
          )
      )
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
      AND EXISTS (
        SELECT 1 FROM public.attendance_sessions s
        WHERE s.id = attendance_records.session_id
          AND (
            public.is_faculty_for_subject(s.subject, s.code)
            OR (public.current_user_name() <> '' AND LOWER(s.taken_by) = LOWER(public.current_user_name()))
          )
      )
    )
  );

DROP POLICY IF EXISTS "Strict records admin delete" ON public.attendance_records;
CREATE POLICY "Strict records admin delete"
  ON public.attendance_records
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 10. Strict RLS for public.leaves
DROP POLICY IF EXISTS "Strict leaves select" ON public.leaves;
CREATE POLICY "Strict leaves select"
  ON public.leaves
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
          AND (cr.id = leaves.student_id OR cr.roll_no = leaves.roll_no)
      )
    )
    OR (
      public.is_faculty()
      AND EXISTS (
        SELECT 1
        FROM public.class_roster cr
        JOIN public.subjects s ON s.department = cr.department
        WHERE (cr.id = leaves.student_id OR cr.roll_no = leaves.roll_no)
          AND (
            LOWER(s.faculty_email) = public.current_user_email()
            OR (public.current_user_name() <> '' AND LOWER(s.faculty) = LOWER(public.current_user_name()))
          )
      )
    )
  );

DROP POLICY IF EXISTS "Strict leaves insert" ON public.leaves;
CREATE POLICY "Strict leaves insert"
  ON public.leaves
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      public.current_user_role() = 'STUDENT'
      AND (
        student_id = (SELECT auth.uid())::text
        OR (public.current_user_roll_no() <> '' AND roll_no = public.current_user_roll_no())
      )
    )
  );

DROP POLICY IF EXISTS "Strict leaves update" ON public.leaves;
CREATE POLICY "Strict leaves update"
  ON public.leaves
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.is_faculty()
      AND EXISTS (
        SELECT 1
        FROM public.class_roster cr
        JOIN public.subjects s ON s.department = cr.department
        WHERE (cr.id = leaves.student_id OR cr.roll_no = leaves.roll_no)
          AND (
            LOWER(s.faculty_email) = public.current_user_email()
            OR (public.current_user_name() <> '' AND LOWER(s.faculty) = LOWER(public.current_user_name()))
          )
      )
    )
    OR (
      public.current_user_role() = 'STUDENT'
      AND status = 'PENDING'
      AND (
        student_id = (SELECT auth.uid())::text
        OR (public.current_user_roll_no() <> '' AND roll_no = public.current_user_roll_no())
      )
    )
  );

DROP POLICY IF EXISTS "Strict leaves delete" ON public.leaves;
CREATE POLICY "Strict leaves delete"
  ON public.leaves
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.current_user_role() = 'STUDENT'
      AND status = 'PENDING'
      AND (
        student_id = (SELECT auth.uid())::text
        OR (public.current_user_roll_no() <> '' AND roll_no = public.current_user_roll_no())
      )
    )
  );

-- 11. Strict RLS for public.announcements
DROP POLICY IF EXISTS "Strict announcements select" ON public.announcements;
CREATE POLICY "Strict announcements select"
  ON public.announcements
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_faculty()
    OR public.is_librarian()
    OR target_role = 'ALL'
    OR target_role = public.current_user_role()
  );

DROP POLICY IF EXISTS "Strict announcements insert" ON public.announcements;
CREATE POLICY "Strict announcements insert"
  ON public.announcements
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR public.is_faculty()
  );

DROP POLICY IF EXISTS "Strict announcements update" ON public.announcements;
CREATE POLICY "Strict announcements update"
  ON public.announcements
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_faculty()
  );

DROP POLICY IF EXISTS "Strict announcements delete" ON public.announcements;
CREATE POLICY "Strict announcements delete"
  ON public.announcements
  FOR DELETE
  TO authenticated
  USING (public.is_admin());
