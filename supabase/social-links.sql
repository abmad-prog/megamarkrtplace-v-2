-- MEGA Marketplace — social links stored in platform_settings and edited by super admins.
-- Run manually in the Supabase SQL editor. Safe to run more than once.

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS facebook_url text,
  ADD COLUMN IF NOT EXISTS instagram_url text,
  ADD COLUMN IF NOT EXISTS tiktok_url text,
  ADD COLUMN IF NOT EXISTS youtube_url text;

DROP FUNCTION IF EXISTS public.get_public_platform_settings();

CREATE FUNCTION public.get_public_platform_settings()
 RETURNS TABLE (
   id integer,
   site_name text,
   tagline_en text,
   tagline_fr text,
   tagline_ar text,
   require_ad_approval boolean,
   maintenance_mode boolean,
   announcement_banner text,
   max_images_per_ad integer,
   facebook_url text,
   instagram_url text,
   tiktok_url text,
   youtube_url text,
   updated_at timestamp with time zone
 )
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    ps.id,
    ps.site_name,
    ps.tagline_en,
    ps.tagline_fr,
    ps.tagline_ar,
    ps.require_ad_approval,
    ps.maintenance_mode,
    ps.announcement_banner,
    ps.max_images_per_ad,
    ps.facebook_url,
    ps.instagram_url,
    ps.tiktok_url,
    ps.youtube_url,
    ps.updated_at
  FROM public.platform_settings ps
  WHERE ps.id = 1
  LIMIT 1;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_public_platform_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_platform_settings() TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
