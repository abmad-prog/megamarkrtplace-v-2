-- The public seller view can be switched to security_invoker=on by an
-- external ALTER VIEW as postgres (seen 3 times in pg_stat_statements), which
-- makes anon lose access. Give anon the public profile columns of active
-- sellers only, so the view works with security_invoker on or off.
-- Keep this column list in sync with the view definition.
DROP POLICY IF EXISTS "Public reads active seller profiles" ON public.profiles;
CREATE POLICY "Public reads active seller profiles"
ON public.profiles
FOR SELECT
TO anon
USING (status = 'ACTIVE'::user_status);

GRANT SELECT (id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at, status)
ON public.profiles
TO anon;
