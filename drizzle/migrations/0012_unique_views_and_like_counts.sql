-- Count each ad view once per visitor, for signed-in users and guests.
ALTER TABLE public.ad_views ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE public.ad_views ADD COLUMN IF NOT EXISTS visitor_key text;
ALTER TABLE public.ad_views DROP CONSTRAINT IF EXISTS ad_views_pkey;
ALTER TABLE public.ad_views ALTER COLUMN viewer_id DROP NOT NULL;
UPDATE public.ad_views SET visitor_key = 'u:' || viewer_id::text WHERE visitor_key IS NULL AND viewer_id IS NOT NULL;
ALTER TABLE public.ad_views ALTER COLUMN visitor_key SET NOT NULL;
ALTER TABLE public.ad_views ADD CONSTRAINT ad_views_pkey PRIMARY KEY (id);
CREATE UNIQUE INDEX IF NOT EXISTS ad_views_ad_visitor_key ON public.ad_views (ad_id, visitor_key);

DROP FUNCTION IF EXISTS public.increment_ad_views(uuid);

CREATE OR REPLACE FUNCTION public.increment_ad_views(_ad_id uuid, _visitor_key text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _owner_id uuid;
  _key text;
BEGIN
  IF _uid IS NOT NULL THEN
    IF NOT public.is_active_user(_uid) THEN
      RETURN;
    END IF;
    _key := 'u:' || _uid::text;
  ELSE
    IF _visitor_key IS NULL OR _visitor_key !~ '^[A-Za-z0-9-]{8,64}$' THEN
      RETURN;
    END IF;
    _key := 'g:' || _visitor_key;
  END IF;

  SELECT user_id INTO _owner_id
  FROM public.ads
  WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;

  IF _owner_id IS NULL OR _owner_id = _uid THEN
    RETURN;
  END IF;

  INSERT INTO public.ad_views (ad_id, viewer_id, visitor_key)
  VALUES (_ad_id, _uid, _key)
  ON CONFLICT (ad_id, visitor_key) DO NOTHING;

  IF FOUND THEN
    PERFORM set_config('app.internal_view_increment', '1', true);
    UPDATE public.ads
    SET views = views + 1
    WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_ad_views(uuid, text) TO anon, authenticated;

-- Like counter on each ad, kept in sync by a trigger on favorites.
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS likes_count integer NOT NULL DEFAULT 0;

UPDATE public.ads a
SET likes_count = f.c
FROM (SELECT ad_id, count(*)::int AS c FROM public.favorites GROUP BY ad_id) f
WHERE f.ad_id = a.id;

CREATE OR REPLACE FUNCTION public.sync_ad_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('app.internal_likes_update', '1', true);
  IF TG_OP = 'INSERT' THEN
    UPDATE public.ads SET likes_count = likes_count + 1 WHERE id = NEW.ad_id;
    RETURN NEW;
  END IF;
  UPDATE public.ads SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.ad_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS favorites_sync_likes ON public.favorites;
CREATE TRIGGER favorites_sync_likes
AFTER INSERT OR DELETE ON public.favorites
FOR EACH ROW EXECUTE FUNCTION public.sync_ad_likes_count();

-- Only the system may change counters.
CREATE OR REPLACE FUNCTION public.protect_ad_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    IF NEW.likes_count IS DISTINCT FROM OLD.likes_count
      AND current_setting('app.internal_likes_update', true) IS DISTINCT FROM '1' THEN
      RAISE EXCEPTION 'Only the system can update listing like counts';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
