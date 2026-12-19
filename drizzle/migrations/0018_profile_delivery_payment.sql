-- Delivery and payment methods belong to the seller profile.
-- Sellers pick them once in their profile, and the public seller page shows them.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS delivery_options text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS payment_options text[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone,
       delivery_options, payment_options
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
  payment_options text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image,
         CASE WHEN p.show_phone THEN p.phone ELSE NULL END,
         p.delivery_options, p.payment_options
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;

-- Keep existing sellers filled: copy the options their ads already use.
UPDATE public.profiles p
SET delivery_options = d.options
FROM (
  SELECT user_id, array_agg(DISTINCT opt) AS options
  FROM public.ads, unnest(delivery_options) AS opt
  GROUP BY user_id
) d
WHERE d.user_id = p.id AND p.delivery_options = '{}';

UPDATE public.profiles p
SET payment_options = d.options
FROM (
  SELECT user_id, array_agg(DISTINCT opt) AS options
  FROM public.ads, unnest(payment_options) AS opt
  GROUP BY user_id
) d
WHERE d.user_id = p.id AND p.payment_options = '{}';
