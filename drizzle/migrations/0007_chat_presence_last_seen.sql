-- Chat presence and read state.
-- The public seller view must run with the view owner's rights so anon can read
-- only its public columns, because anon has no SELECT grant on public.profiles.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

ALTER VIEW public.public_seller_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

-- Return the other user's last seen time only to users who share a conversation.
CREATE OR REPLACE FUNCTION public.get_chat_peer_last_seen(_peer_id uuid)
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.last_seen_at
  FROM public.profiles p
  WHERE p.id = _peer_id
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.conversation_participants mine
      JOIN public.conversation_participants theirs
        ON theirs.conversation_id = mine.conversation_id
      WHERE mine.user_id = auth.uid()
        AND theirs.user_id = _peer_id
    );
$$;

REVOKE EXECUTE ON FUNCTION public.get_chat_peer_last_seen(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_chat_peer_last_seen(uuid) TO authenticated, service_role;
