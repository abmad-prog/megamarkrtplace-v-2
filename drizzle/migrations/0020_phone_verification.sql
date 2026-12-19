-- Dual verification: email + Algerian phone, with OTP storage and trust flags.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_verified_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS phone_verified_at timestamp with time zone;

-- Accounts that already confirmed their email keep that credit.
UPDATE public.profiles p
SET email_verified = true,
    email_verified_at = u.email_confirmed_at
FROM auth.users u
WHERE u.id = p.id
  AND u.email_confirmed_at IS NOT NULL
  AND p.email_verified = false;

-- OTP rows live only on the server. RLS stays on and no policy is created.
CREATE TABLE IF NOT EXISTS public.phone_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text NOT NULL,
  otp_code text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS phone_verifications_user_created_idx
  ON public.phone_verifications (user_id, created_at DESC);

ALTER TABLE public.phone_verifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.phone_verifications FROM anon, authenticated;
GRANT ALL ON TABLE public.phone_verifications TO service_role;

-- Users may edit their profile, but never set the trust flags.
-- A new phone number always loses its verification.
CREATE OR REPLACE FUNCTION public.profiles_guard_verification_flags()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      NEW.phone_verified := false;
      NEW.phone_verified_at := NULL;
      NEW.email_verified := false;
      NEW.email_verified_at := NULL;
    END IF;
    RETURN NEW;
  END IF;

  -- The phone changed without a proof: drop the old proof.
  IF NEW.phone IS DISTINCT FROM OLD.phone
     AND NEW.phone_verified IS NOT DISTINCT FROM OLD.phone_verified THEN
    NEW.phone_verified := false;
    NEW.phone_verified_at := NULL;
  END IF;

  -- Only the Auth trigger may change the email credit.
  IF NEW.email_verified IS DISTINCT FROM OLD.email_verified AND auth.uid() IS NOT NULL THEN
    NEW.email_verified := OLD.email_verified;
    NEW.email_verified_at := OLD.email_verified_at;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_verification_flags ON public.profiles;
CREATE TRIGGER profiles_guard_verification_flags
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_guard_verification_flags();

-- Users cannot write the trust columns directly with the anon key.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (account_type, avatar, bio, commune, cover_image, delivery_options, email,
              favorite_categories, is_verified, last_seen_at, legacy_user_id, name,
              onboarding_completed, payment_options, phone, show_phone, status, updated_at,
              whatsapp, wilaya)
  ON public.profiles TO authenticated;

-- Called only from the sendPhoneOtp server function. The table stays locked.
CREATE OR REPLACE FUNCTION public.request_phone_otp(_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _recent timestamptz;
  _code text;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('error', 'unauthorized');
  END IF;
  IF _phone !~ '^\+213[5-7][0-9]{8}$' THEN
    RETURN jsonb_build_object('error', 'invalid_phone');
  END IF;

  SELECT created_at INTO _recent
  FROM public.phone_verifications
  WHERE user_id = _uid AND phone = _phone
  ORDER BY created_at DESC
  LIMIT 1;

  IF _recent IS NOT NULL AND _recent > now() - interval '60 seconds' THEN
    RETURN jsonb_build_object(
      'error', 'rate_limited',
      'retry_after', GREATEST(1, 60 - EXTRACT(EPOCH FROM (now() - _recent))::int)
    );
  END IF;

  DELETE FROM public.phone_verifications WHERE user_id = _uid;
  _code := lpad((floor(random() * 900000) + 100000)::text, 6, '0');
  INSERT INTO public.phone_verifications (user_id, phone, otp_code, expires_at)
  VALUES (_uid, _phone, _code, now() + interval '5 minutes');

  RETURN jsonb_build_object('ok', true, 'code', _code);
END;
$$;

REVOKE ALL ON FUNCTION public.request_phone_otp(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_phone_otp(text) TO authenticated;

-- Called only from the verifyPhoneOtp server function.
-- The code is checked here, so a direct call cannot skip the OTP.
CREATE OR REPLACE FUNCTION public.verify_phone_otp(_phone text, _code text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _row public.phone_verifications;
BEGIN
  IF _uid IS NULL THEN
    RETURN 'unauthorized';
  END IF;

  SELECT * INTO _row
  FROM public.phone_verifications
  WHERE user_id = _uid AND phone = _phone
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN 'expired';
  END IF;
  IF _row.expires_at < now() THEN
    DELETE FROM public.phone_verifications WHERE id = _row.id;
    RETURN 'expired';
  END IF;
  IF _row.attempts >= 5 THEN
    DELETE FROM public.phone_verifications WHERE id = _row.id;
    RETURN 'too_many_attempts';
  END IF;
  IF _row.otp_code <> _code THEN
    UPDATE public.phone_verifications SET attempts = attempts + 1 WHERE id = _row.id;
    RETURN 'invalid_code';
  END IF;

  UPDATE public.profiles
  SET phone = _phone,
      phone_verified = true,
      phone_verified_at = now(),
      updated_at = now()
  WHERE id = _uid;

  DELETE FROM public.phone_verifications WHERE user_id = _uid;
  RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.verify_phone_otp(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.verify_phone_otp(text, text) TO authenticated;

-- Keep the email credit in step with Supabase Auth.
CREATE OR REPLACE FUNCTION public.sync_auth_email_verified()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NEW.email_confirmed_at IS DISTINCT FROM OLD.email_confirmed_at THEN
    PERFORM set_config('mega.email_verify', 'on', true);
    UPDATE public.profiles
    SET email_verified = NEW.email_confirmed_at IS NOT NULL,
        email_verified_at = NEW.email_confirmed_at
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_verified ON auth.users;
CREATE TRIGGER on_auth_user_email_verified
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_auth_email_verified();

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone,
       delivery_options, payment_options,
       account_type, onboarding_completed,
       email_verified, phone_verified
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

ALTER VIEW public.public_seller_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.get_public_seller_profiles(uuid[]);

CREATE OR REPLACE FUNCTION public.get_public_seller_profiles(_ids uuid[])
RETURNS TABLE (
  id uuid,
  name text,
  avatar text,
  is_verified boolean,
  wilaya text,
  commune text,
  created_at timestamp with time zone,
  bio text,
  cover_image text,
  phone text,
  delivery_options text[],
  payment_options text[],
  account_type text,
  onboarding_completed boolean,
  email_verified boolean,
  phone_verified boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image,
         CASE WHEN p.show_phone THEN p.phone ELSE NULL END,
         p.delivery_options, p.payment_options,
         p.account_type, p.onboarding_completed,
         p.email_verified, p.phone_verified
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;
