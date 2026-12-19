-- 1. Require active account status in is_admin and is_super_admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND public.is_active_user(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role IN ('admin'::app_role, 'super_admin'::app_role)
    )
$function$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND public.is_active_user(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = 'super_admin'::app_role
    )
$function$;

-- Restrict execution of auth helper functions to authenticated and service_role
REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_super_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_active_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) TO authenticated, service_role;

-- 2. Prevent sellers from featuring their own ads or tampering with views/ownership
DROP POLICY IF EXISTS "Authenticated users can create their own ads" ON public.ads;
CREATE POLICY "Authenticated users can create their own ads"
ON public.ads
FOR INSERT
TO authenticated
WITH CHECK (
  (
    auth.uid() = user_id
    AND public.is_active_user(auth.uid())
    AND is_featured = false
    AND views = 0
  )
  OR public.is_admin(auth.uid())
);

CREATE OR REPLACE FUNCTION public.protect_ad_privileged_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.is_featured IS DISTINCT FROM OLD.is_featured
      OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Only administrators can modify featured status or listing ownership';
    END IF;
    IF NEW.views IS DISTINCT FROM OLD.views
      AND current_setting('app.internal_view_increment', true) IS DISTINCT FROM '1' THEN
      RAISE EXCEPTION 'Only the system can update listing view counts';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_protect_ad_privileged_fields ON public.ads;
CREATE TRIGGER trg_protect_ad_privileged_fields
BEFORE UPDATE ON public.ads
FOR EACH ROW
EXECUTE FUNCTION public.protect_ad_privileged_fields();

-- 3. Deduplicate listing views per signed-in non-owner user
CREATE TABLE IF NOT EXISTS public.ad_views (
  ad_id uuid NOT NULL REFERENCES public.ads(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (ad_id, viewer_id)
);

GRANT ALL ON public.ad_views TO service_role;
ALTER TABLE public.ad_views ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.increment_ad_views(_ad_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _viewer_id uuid := auth.uid();
  _owner_id uuid;
BEGIN
  IF _viewer_id IS NULL OR NOT public.is_active_user(_viewer_id) THEN
    RETURN;
  END IF;

  SELECT user_id INTO _owner_id
  FROM public.ads
  WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;

  IF _owner_id IS NULL OR _owner_id = _viewer_id THEN
    RETURN;
  END IF;

  INSERT INTO public.ad_views (ad_id, viewer_id)
  VALUES (_ad_id, _viewer_id)
  ON CONFLICT (ad_id, viewer_id) DO NOTHING;

  IF FOUND THEN
    PERFORM set_config('app.internal_view_increment', '1', true);
    UPDATE public.ads
    SET views = views + 1
    WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;
  END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.increment_ad_views(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_ad_views(uuid) TO authenticated, service_role;

-- 4. Require active listing owned by target seller in start_or_get_conversation
CREATE OR REPLACE FUNCTION public.start_or_get_conversation(_other_user_id uuid, _ad_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _me uuid := auth.uid();
  _conv_id uuid;
BEGIN
  IF _me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF NOT public.is_active_user(_me) THEN
    RAISE EXCEPTION 'Account is not active';
  END IF;
  IF _me = _other_user_id THEN
    RAISE EXCEPTION 'Cannot start a conversation with yourself';
  END IF;
  IF _ad_id IS NULL THEN
    RAISE EXCEPTION 'A listing is required to start a conversation';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.ads a
    JOIN public.profiles p ON p.id = a.user_id
    WHERE a.id = _ad_id
      AND a.user_id = _other_user_id
      AND a.status = 'ACTIVE'::ad_status
      AND p.status = 'ACTIVE'::user_status
  ) THEN
    RAISE EXCEPTION 'Conversations can only be started with the active seller of an active listing';
  END IF;

  SELECT c.id INTO _conv_id
  FROM public.conversations c
  JOIN public.conversation_participants p1 ON p1.conversation_id = c.id AND p1.user_id = _me
  JOIN public.conversation_participants p2 ON p2.conversation_id = c.id AND p2.user_id = _other_user_id
  WHERE c.ad_id = _ad_id
  LIMIT 1;

  IF _conv_id IS NOT NULL THEN
    RETURN _conv_id;
  END IF;

  INSERT INTO public.conversations (ad_id) VALUES (_ad_id) RETURNING id INTO _conv_id;
  INSERT INTO public.conversation_participants (conversation_id, user_id) VALUES (_conv_id, _me), (_conv_id, _other_user_id);

  RETURN _conv_id;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.start_or_get_conversation(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_or_get_conversation(uuid, uuid) TO authenticated, service_role;

-- 5. Restrict platform_settings table to admins and expose non-sensitive fields via RPC
DROP POLICY IF EXISTS "Platform settings are readable" ON public.platform_settings;
REVOKE SELECT ON public.platform_settings FROM anon;

CREATE POLICY "Admins can read platform settings"
ON public.platform_settings
FOR SELECT
TO authenticated
USING (public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.get_public_platform_settings()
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
    ps.updated_at
  FROM public.platform_settings ps
  WHERE ps.id = 1
  LIMIT 1;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_public_platform_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_platform_settings() TO anon, authenticated, service_role;

-- 6. Remove direct public INSERT policy on contact_messages (submissions use validated server function)
DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
REVOKE INSERT ON public.contact_messages FROM anon, authenticated;