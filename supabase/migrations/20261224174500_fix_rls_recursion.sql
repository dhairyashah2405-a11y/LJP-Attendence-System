-- Fix cross-table RLS recursion between class_roster and subjects

CREATE OR REPLACE FUNCTION public.is_faculty_for_department(p_department text)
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
    AND s.department = p_department
  );
$$;

CREATE OR REPLACE FUNCTION public.is_parent_for_department(p_department text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.class_roster cr
    WHERE LOWER(cr.parent_email) = public.current_user_email()
      AND cr.department = p_department
  );
$$;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = id
    OR public.is_admin()
    OR (public.is_parent() AND LOWER(parent_email) = public.current_user_email())
    OR (public.is_faculty() AND role = 'STUDENT' AND public.is_faculty_for_department(profiles.department))
  );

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
    OR (public.current_user_role() = 'STUDENT' AND department = public.current_user_department())
    OR (public.is_parent() AND public.is_parent_for_department(subjects.department))
  );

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
    OR (public.is_parent() AND LOWER(parent_email) = public.current_user_email())
    OR (public.is_faculty() AND public.is_faculty_for_department(class_roster.department))
  );

DROP POLICY IF EXISTS "Strict roster faculty update" ON public.class_roster;
CREATE POLICY "Strict roster faculty update"
  ON public.class_roster
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (public.is_faculty() AND public.is_faculty_for_department(class_roster.department))
  )
  WITH CHECK (
    public.is_admin()
    OR (public.is_faculty() AND public.is_faculty_for_department(class_roster.department))
  );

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
    OR (public.is_parent() AND public.is_parent_for_department(assignments.department))
  );

-- Ensure authenticated role has table privileges (row-level access is still strictly enforced by RLS)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
