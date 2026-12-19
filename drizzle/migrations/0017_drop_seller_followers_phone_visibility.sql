-- Remove the duplicate seller_followers table.
-- Follow counts and is_following already read public.follows directly, so the
-- mirror table and its trigger add nothing.

DROP TRIGGER IF EXISTS follows_mirror_seller_followers ON public.follows;
DROP FUNCTION IF EXISTS public.sync_seller_follower();
DROP TABLE IF EXISTS public.seller_followers;

-- Sellers choose if their phone number is public on their profile page.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS show_phone boolean NOT NULL DEFAULT false;

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone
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
  phone text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image,
         CASE WHEN p.show_phone THEN p.phone ELSE NULL END
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;
