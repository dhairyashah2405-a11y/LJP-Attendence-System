-- Remove the institutional email & 6-digit OTP enforcement trigger on auth.users
-- (Does not drop any tables.)

DROP TRIGGER IF EXISTS trg_enforce_institutional_email_on_signup ON auth.users;
DROP FUNCTION IF EXISTS public.enforce_institutional_email_on_signup();
