-- Phase 4: Private Storage Buckets, Face Data with Consent/Delete,
-- Server-Verified QR Attendance (expiry + no duplicates), and Realtime.

-- 1. Private Storage Buckets
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('leave-documents', 'leave-documents', false),
  ('profile-photos', 'profile-photos', false),
  ('face-images', 'face-images', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Storage RLS: users own folder <auth.uid()>/...
DROP POLICY IF EXISTS "Users manage own private storage objects" ON storage.objects;
CREATE POLICY "Users manage own private storage objects"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id IN ('leave-documents', 'profile-photos', 'face-images')
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_admin()
    )
  )
  WITH CHECK (
    bucket_id IN ('leave-documents', 'profile-photos', 'face-images')
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "Faculty can view leave documents" ON storage.objects;
CREATE POLICY "Faculty can view leave documents"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'leave-documents'
    AND (public.is_faculty() OR public.is_admin())
  );

-- 2. Face Enrollments table (strict user-only access + consent + delete)
CREATE TABLE IF NOT EXISTS public.face_enrollments (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_given boolean NOT NULL DEFAULT false,
  consent_at timestamptz,
  face_image_path text NOT NULL DEFAULT '',
  descriptor double precision[],
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.face_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own face enrollment" ON public.face_enrollments;
CREATE POLICY "Users manage own face enrollment"
  ON public.face_enrollments
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_admin())
  WITH CHECK ((SELECT auth.uid()) = user_id OR public.is_admin());

-- 3. Server-verified QR Sessions & Duplicate Prevention
CREATE TABLE IF NOT EXISTS public.qr_sessions (
  id text PRIMARY KEY,
  attendance_session_id text NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL,
  subject_id text NOT NULL DEFAULT '',
  subject_name text NOT NULL,
  subject_code text NOT NULL,
  faculty_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  faculty_name text NOT NULL DEFAULT '',
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS qr_sessions_token_idx ON public.qr_sessions(token);
CREATE INDEX IF NOT EXISTS qr_sessions_expires_idx ON public.qr_sessions(expires_at);

ALTER TABLE public.qr_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Faculty and admin manage qr_sessions" ON public.qr_sessions;
CREATE POLICY "Faculty and admin manage qr_sessions"
  ON public.qr_sessions
  FOR ALL
  TO authenticated
  USING (public.is_admin() OR public.is_faculty())
  WITH CHECK (public.is_admin() OR public.is_faculty());

-- Prevent duplicate attendance marking for the same student in the same session
CREATE UNIQUE INDEX IF NOT EXISTS attendance_records_unique_session_student_idx
  ON public.attendance_records(session_id, student_id)
  WHERE session_id IS NOT NULL AND student_id IS NOT NULL;

-- Create a server-side QR attendance session with expiry
CREATE OR REPLACE FUNCTION public.create_qr_attendance_session(
  p_subject_id text,
  p_subject_name text,
  p_subject_code text,
  p_ttl_seconds integer DEFAULT 60
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role text;
  v_user_name text;
  v_session_id text;
  v_qr_id text;
  v_token text;
  v_expires_at timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Authentication required.');
  END IF;

  v_role := public.current_user_role();
  IF v_role NOT IN ('FACULTY', 'ADMIN') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only Faculty or Admin can generate QR attendance sessions.');
  END IF;

  v_user_name := COALESCE(NULLIF(public.current_user_name(), ''), 'Faculty');
  v_session_id := 'att_qr_' || to_char(now(), 'YYYYMMDDHH24MISS') || '_' || substr(md5(random()::text), 1, 6);
  v_qr_id := 'qr_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  v_token := 'LJP-' || UPPER(regexp_replace(COALESCE(p_subject_code, 'GEN'), '[^a-zA-Z0-9]', '', 'g')) || '-' || UPPER(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  v_expires_at := now() + make_interval(secs => GREATEST(15, LEAST(COALESCE(p_ttl_seconds, 60), 900)));

  INSERT INTO public.attendance_sessions (
    id, date, subject, code, taken_by, present_count, absent_count, total, percentage
  ) VALUES (
    v_session_id, CURRENT_DATE, p_subject_name, p_subject_code, v_user_name, 0, 0, 0, 0
  );

  INSERT INTO public.qr_sessions (
    id, attendance_session_id, token, subject_id, subject_name, subject_code, faculty_id, faculty_name, expires_at
  ) VALUES (
    v_qr_id, v_session_id, v_token, COALESCE(p_subject_id, ''), p_subject_name, p_subject_code, auth.uid(), v_user_name, v_expires_at
  );

  RETURN jsonb_build_object(
    'success', true,
    'session_id', v_session_id,
    'token', v_token,
    'expires_at', v_expires_at
  );
END;
$$;

-- Server-side QR verification (checks token, expiry, and blocks duplicate marking)
CREATE OR REPLACE FUNCTION public.verify_qr_attendance(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid;
  v_qr public.qr_sessions;
  v_name text;
  v_roll text;
  v_already_marked boolean;
  v_present integer;
  v_total integer;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Please sign in to mark QR attendance.');
  END IF;

  SELECT * INTO v_qr
  FROM public.qr_sessions
  WHERE token = TRIM(COALESCE(p_token, ''))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Invalid QR token. Please scan an active classroom QR code.');
  END IF;

  IF v_qr.expires_at < now() THEN
    RETURN jsonb_build_object('success', false, 'expired', true, 'message', 'This QR code has expired. Please scan the newly refreshed QR code.');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.attendance_records
    WHERE session_id = v_qr.attendance_session_id
      AND student_id = v_uid::text
  ) INTO v_already_marked;

  IF v_already_marked THEN
    RETURN jsonb_build_object(
      'success', false,
      'duplicate', true,
      'message', 'Attendance already marked for ' || v_qr.subject_name || ' in this session.'
    );
  END IF;

  SELECT COALESCE(NULLIF(name, ''), 'Student'), COALESCE(roll_no, '')
  INTO v_name, v_roll
  FROM public.profiles
  WHERE id = v_uid;

  INSERT INTO public.attendance_records (
    id, session_id, student_id, student_name, roll_no, status
  ) VALUES (
    'rec_' || v_qr.attendance_session_id || '_' || v_uid::text,
    v_qr.attendance_session_id,
    v_uid::text,
    COALESCE(v_name, 'Student'),
    COALESCE(v_roll, ''),
    'PRESENT'
  );

  SELECT
    COUNT(*) FILTER (WHERE status IN ('PRESENT', 'LATE')),
    COUNT(*)
  INTO v_present, v_total
  FROM public.attendance_records
  WHERE session_id = v_qr.attendance_session_id;

  UPDATE public.attendance_sessions
  SET
    present_count = v_present,
    total = v_total,
    percentage = CASE WHEN v_total > 0 THEN ROUND((v_present::numeric / v_total::numeric) * 100.0, 2) ELSE 0 END
  WHERE id = v_qr.attendance_session_id;

  RETURN jsonb_build_object(
    'success', true,
    'subject_name', v_qr.subject_name,
    'subject_code', v_qr.subject_code,
    'session_id', v_qr.attendance_session_id,
    'message', 'QR Attendance verified and recorded for ' || v_qr.subject_name || '.'
  );
END;
$$;

-- 4. Enable Realtime for attendance, leaves, announcements, and notifications
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_sessions;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_records;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.leaves;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.announcements;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.parent_notifications;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
