-- Advanced Institutional Email Validation, Admin Domain Whitelist, & Secure 6-Digit OTPs

-- 1. Case-insensitive unique constraint on profiles.email
CREATE UNIQUE INDEX IF NOT EXISTS profiles_email_lower_uidx
  ON public.profiles (LOWER(email))
  WHERE email <> '';

-- 2. Administrator-managed whitelist of approved institutional domains
CREATE TABLE IF NOT EXISTS public.approved_institutional_domains (
  domain text PRIMARY KEY,
  institution_name text NOT NULL DEFAULT '',
  allow_personal_override boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  added_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed initial approved institutional domains (supports Indian & international .edu / .edu.in / .ac.in)
INSERT INTO public.approved_institutional_domains (domain, institution_name, allow_personal_override, is_active)
VALUES
  ('ljku.edu.in', 'LJ University / LJ Polytechnic', false, true),
  ('ljp.edu.in', 'LJ Polytechnic Ahmedabad', false, true),
  ('ljpolytechnic.ac.in', 'LJ Polytechnic (AC.IN)', false, true),
  ('gtu.edu.in', 'Gujarat Technological University', false, true)
ON CONFLICT (domain) DO NOTHING;

ALTER TABLE public.approved_institutional_domains ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active approved domains" ON public.approved_institutional_domains;
CREATE POLICY "Public can read active approved domains"
  ON public.approved_institutional_domains
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage approved domains" ON public.approved_institutional_domains;
CREATE POLICY "Admins manage approved domains"
  ON public.approved_institutional_domains
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Secure OTP storage (hashed OTPs, 5-min expiry, 60s cooldown, max 5 attempts)
CREATE TABLE IF NOT EXISTS public.email_verification_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  otp_hash text NOT NULL,
  salt text NOT NULL,
  expires_at timestamptz NOT NULL,
  resend_available_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  verified_at timestamptz,
  invalidated boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_verification_otps_email_idx
  ON public.email_verification_otps (LOWER(email), created_at DESC);

ALTER TABLE public.email_verification_otps ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: accessed strictly by Edge Functions (service_role) & SECURITY DEFINER triggers

-- 4. Server-side rate limiting table
CREATE TABLE IF NOT EXISTS public.email_rate_limits (
  rate_key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 1
);

ALTER TABLE public.email_rate_limits ENABLE ROW LEVEL SECURITY;

-- 5. Helper to check if an email is already registered in auth.users or profiles
CREATE OR REPLACE FUNCTION public.is_email_registered(p_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users WHERE LOWER(email) = LOWER(TRIM(p_email))
  ) OR EXISTS (
    SELECT 1 FROM public.profiles WHERE LOWER(email) = LOWER(TRIM(p_email))
  );
$$;

-- 6. Backend enforcement trigger on auth.users signup (prevents DevTools bypass)
CREATE OR REPLACE FUNCTION public.enforce_institutional_email_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email text;
  v_domain text;
  v_provider text;
  v_approved boolean := false;
  v_personal_override boolean := false;
  v_verified_otp_id uuid;
BEGIN
  v_email := LOWER(TRIM(COALESCE(NEW.email, '')));
  v_provider := COALESCE(NEW.raw_app_meta_data ->> 'provider', 'email');

  -- Only enforce OTP + domain gate for direct email/password signups
  IF v_provider <> 'email' THEN
    RETURN NEW;
  END IF;

  IF v_email = '' OR position('@' IN v_email) = 0 THEN
    RAISE EXCEPTION 'Invalid email address.';
  END IF;

  v_domain := split_part(v_email, '@', 2);

  -- Check admin-managed whitelist (exact domain or subdomain of an approved domain)
  SELECT true, d.allow_personal_override
  INTO v_approved, v_personal_override
  FROM public.approved_institutional_domains d
  WHERE d.is_active = true
    AND (v_domain = d.domain OR v_domain LIKE '%.' || d.domain)
  LIMIT 1;

  IF NOT COALESCE(v_approved, false) THEN
    RAISE EXCEPTION 'Email domain "%" is not an approved institutional domain.', v_domain;
  END IF;

  -- Reject common personal providers unless explicitly approved with allow_personal_override = true
  IF v_domain IN (
    'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.in', 'ymail.com',
    'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'icloud.com',
    'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'rediffmail.com'
  ) AND NOT COALESCE(v_personal_override, false) THEN
    RAISE EXCEPTION 'Personal email providers (%) are not allowed. Use an approved institutional email.', v_domain;
  END IF;

  -- Require a verified OTP within the last 15 minutes (and consume/invalidate it)
  SELECT id INTO v_verified_otp_id
  FROM public.email_verification_otps
  WHERE LOWER(email) = v_email
    AND verified_at IS NOT NULL
    AND verified_at >= now() - interval '15 minutes'
  ORDER BY verified_at DESC
  LIMIT 1;

  IF v_verified_otp_id IS NULL THEN
    RAISE EXCEPTION 'Email OTP verification is required before creating an account.';
  END IF;

  UPDATE public.email_verification_otps
  SET invalidated = true
  WHERE id = v_verified_otp_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_institutional_email_on_signup ON auth.users;
CREATE TRIGGER trg_enforce_institutional_email_on_signup
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_institutional_email_on_signup();

GRANT SELECT ON public.approved_institutional_domains TO anon, authenticated;
GRANT ALL ON public.approved_institutional_domains TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_email_registered(text) TO anon, authenticated;
