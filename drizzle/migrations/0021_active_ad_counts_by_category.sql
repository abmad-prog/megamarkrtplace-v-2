-- Active ad count per category, counted in the database.
-- The app used to download every active ad id and count them in the browser.
-- That gets slow as the marketplace grows. This returns one row per category
-- with ads, so the payload stays small whatever the total number of ads is.
CREATE OR REPLACE FUNCTION public.get_active_ad_counts_by_category()
RETURNS TABLE (category_id uuid, ad_count bigint)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT a.category_id, count(*)::bigint AS ad_count
  FROM public.ads a
  WHERE a.status = 'ACTIVE'::ad_status
  GROUP BY a.category_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_active_ad_counts_by_category() TO anon, authenticated, service_role;
