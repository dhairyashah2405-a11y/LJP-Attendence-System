-- Support Faculty Leave -> Admin Approval and Student Leave -> Faculty & Admin Approval

ALTER TABLE public.leaves
  ADD COLUMN IF NOT EXISTS applicant_role text NOT NULL DEFAULT 'STUDENT';

DO $$ BEGIN
  ALTER TABLE public.leaves
    ADD CONSTRAINT leaves_applicant_role_check
    CHECK (applicant_role IN ('STUDENT', 'FACULTY', 'ADMIN'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS leaves_applicant_role_idx ON public.leaves(applicant_role);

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
      AND (
        applicant_role = 'STUDENT'
        OR student_id = (SELECT auth.uid())::text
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
      AND applicant_role = 'STUDENT'
      AND (
        student_id = (SELECT auth.uid())::text
        OR (public.current_user_roll_no() <> '' AND roll_no = public.current_user_roll_no())
      )
    )
    OR (
      public.is_faculty()
      AND applicant_role = 'FACULTY'
      AND student_id = (SELECT auth.uid())::text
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
      AND applicant_role = 'STUDENT'
    )
    OR (
      status = 'PENDING'
      AND student_id = (SELECT auth.uid())::text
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
      status = 'PENDING'
      AND student_id = (SELECT auth.uid())::text
    )
  );
