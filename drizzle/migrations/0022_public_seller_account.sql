-- Public agency/store info for the seller page.
-- The seller page reads this with the anon key. The table policies call
-- is_account_owner(), which anon cannot execute, so plain table reads fail.
-- This function returns only profile fields and only for ACTIVE accounts.

CREATE OR REPLACE FUNCTION public.get_public_seller_account(_owner_id uuid)
RETURNS TABLE (
  account_type text,
  display_name text,
  avatar text,
  cover_image text,
  bio text,
  wilaya text,
  commune text,
  phone text,
  whatsapp text,
  delivery_options text[],
  payment_options text[],
  is_verified boolean,
  agency_name text,
  address text,
  website text,
  license_number text,
  specialization text,
  team_size integer,
  service_areas text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.account_type, a.display_name, a.avatar, a.cover_image, a.bio,
         a.wilaya, a.commune, a.phone, a.whatsapp,
         a.delivery_options, a.payment_options, a.is_verified,
         g.agency_name, g.address, g.website, g.license_number,
         g.specialization, g.team_size, g.service_areas
  FROM public.accounts a
  LEFT JOIN public.agencies g ON g.account_id = a.id
  WHERE a.owner_user_id = _owner_id
    AND a.status = 'ACTIVE'::public.user_status
  ORDER BY a.created_at ASC
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_seller_account(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.get_public_seller_account(uuid) TO anon, authenticated, service_role;
