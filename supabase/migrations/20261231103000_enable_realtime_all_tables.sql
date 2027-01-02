-- Enable Realtime (supabase_realtime publication) for all application tables in public schema

DO $$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'admin_settings',
    'announcements',
    'approved_institutional_domains',
    'assignments',
    'attendance_records',
    'attendance_sessions',
    'class_roster',
    'face_enrollments',
    'faculty',
    'faculty_punch_ins',
    'leaves',
    'login_activity',
    'parent_notifications',
    'profiles',
    'qr_sessions',
    'subjects',
    'users'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    EXCEPTION WHEN duplicate_object OR undefined_table THEN
      NULL;
    END;
  END LOOP;
END $$;
