-- Allow authenticated students to view assignments uploaded by Faculty or Admin
-- regardless of whether Admin's profile department is 'Administration' or another branch.

DROP POLICY IF EXISTS "Strict assignments select" ON public.assignments;
CREATE POLICY "Strict assignments select"
  ON public.assignments
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR public.is_faculty()
    OR public.is_librarian()
    OR public.current_user_role() = 'STUDENT'
    OR (public.is_parent() AND public.is_parent_for_department(assignments.department))
  );
