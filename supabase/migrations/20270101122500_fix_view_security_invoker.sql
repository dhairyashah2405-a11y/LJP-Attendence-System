-- Set security_invoker = true on logged_in_students_and_faculty so it enforces caller RLS
ALTER VIEW public.logged_in_students_and_faculty
  SET (security_invoker = true);
