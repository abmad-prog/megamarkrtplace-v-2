-- First-run onboarding: account type, completion flag and favorite categories.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_type text,
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS favorite_categories text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_account_type_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_account_type_check
      CHECK (account_type IS NULL OR account_type IN ('individual', 'business'));
  END IF;
END
$$;

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone,
       delivery_options, payment_options,
       account_type, onboarding_completed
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
  onboarding_completed boolean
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
         p.account_type, p.onboarding_completed
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;

-- Accounts that already exist keep working without the welcome flow.
UPDATE public.profiles
SET onboarding_completed = true
WHERE onboarding_completed = false;
