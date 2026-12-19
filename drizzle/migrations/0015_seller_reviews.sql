-- Seller reviews and seller stats.
-- Followers reuse the existing public.follows table, so the app keeps one source
-- of truth for follows and follow notifications.

CREATE OR REPLACE FUNCTION public.has_conversation_with(_other_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants mine
    JOIN public.conversation_participants theirs
      ON theirs.conversation_id = mine.conversation_id
    WHERE mine.user_id = auth.uid()
      AND theirs.user_id = _other_user_id
  );
$$;

REVOKE EXECUTE ON FUNCTION public.has_conversation_with(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_conversation_with(uuid) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.seller_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  ad_id uuid REFERENCES public.ads (id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT seller_reviews_no_self CHECK (buyer_id <> seller_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS seller_reviews_buyer_seller_ad_key
  ON public.seller_reviews (
    buyer_id,
    seller_id,
    (COALESCE(ad_id, '00000000-0000-0000-0000-000000000000'::uuid))
  );

CREATE INDEX IF NOT EXISTS seller_reviews_seller_idx
  ON public.seller_reviews (seller_id, created_at DESC);

ALTER TABLE public.seller_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reviews are public" ON public.seller_reviews;
CREATE POLICY "Reviews are public"
  ON public.seller_reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Buyers with a conversation can review" ON public.seller_reviews;
CREATE POLICY "Buyers with a conversation can review"
  ON public.seller_reviews FOR INSERT TO authenticated
  WITH CHECK (
    buyer_id = auth.uid()
    AND seller_id <> auth.uid()
    AND public.has_conversation_with(seller_id)
  );

DROP POLICY IF EXISTS "Buyers update their own review" ON public.seller_reviews;
CREATE POLICY "Buyers update their own review"
  ON public.seller_reviews FOR UPDATE TO authenticated
  USING (buyer_id = auth.uid())
  WITH CHECK (buyer_id = auth.uid() AND seller_id <> auth.uid());

GRANT SELECT ON public.seller_reviews TO anon, authenticated;
GRANT INSERT, UPDATE ON public.seller_reviews TO authenticated;
GRANT ALL ON public.seller_reviews TO service_role;

CREATE OR REPLACE FUNCTION public.get_seller_stats(p_seller_id uuid)
RETURNS TABLE (
  listings_count bigint,
  reviews_count bigint,
  avg_rating numeric,
  response_rate integer,
  followers_count bigint,
  is_following boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (
      SELECT count(*)
      FROM public.ads a
      WHERE a.user_id = p_seller_id AND a.status = 'ACTIVE'
    ) AS listings_count,
    (
      SELECT count(*)
      FROM public.seller_reviews r
      WHERE r.seller_id = p_seller_id
    ) AS reviews_count,
    (
      SELECT round(avg(r.rating)::numeric, 2)
      FROM public.seller_reviews r
      WHERE r.seller_id = p_seller_id
    ) AS avg_rating,
    COALESCE((
      SELECT CASE
          WHEN count(*) = 0 THEN 0
          ELSE round(100.0 * count(*) FILTER (WHERE replied) / count(*))::integer
        END
      FROM (
        SELECT EXISTS (
          SELECT 1
          FROM public.messages m
          WHERE m.conversation_id = c.id AND m.sender_id = p_seller_id
        ) AS replied
        FROM public.conversations c
        JOIN public.conversation_participants p
          ON p.conversation_id = c.id AND p.user_id = p_seller_id
      ) threads
    ), 0) AS response_rate,
    (
      SELECT count(*)
      FROM public.follows f
      WHERE f.following_id = p_seller_id
    ) AS followers_count,
    (
      SELECT EXISTS (
        SELECT 1
        FROM public.follows f
        WHERE f.following_id = p_seller_id AND f.follower_id = auth.uid()
      )
    ) AS is_following;
$$;

REVOKE EXECUTE ON FUNCTION public.get_seller_stats(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.get_seller_stats(uuid) TO anon, authenticated, service_role;
