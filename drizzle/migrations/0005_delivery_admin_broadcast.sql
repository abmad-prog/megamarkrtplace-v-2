ALTER TABLE public.delivery_companies ADD COLUMN IF NOT EXISTS commission_notes text;

CREATE OR REPLACE FUNCTION public.broadcast_platform_announcement(_title text, _body text, _metadata jsonb DEFAULT '{}'::jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 OR length(coalesce(_body,'')) > 2000 THEN
    RAISE EXCEPTION 'Invalid announcement';
  END IF;
  INSERT INTO public.notifications(user_id, type, title, body, metadata)
  SELECT p.id, 'ADMIN_ANNOUNCEMENT', _title, coalesce(_body,''), coalesce(_metadata,'{}'::jsonb)
  FROM public.profiles p WHERE p.status = 'ACTIVE';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

REVOKE EXECUTE ON FUNCTION public.broadcast_platform_announcement(text, text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.broadcast_platform_announcement(text, text, jsonb) TO authenticated, service_role;