-- 1. Clear a chat for one participant only. The other side keeps its history.
ALTER TABLE public.conversation_participants
  ADD COLUMN IF NOT EXISTS cleared_at timestamp with time zone;

DROP POLICY IF EXISTS "Participants can clear their own thread" ON public.conversation_participants;
CREATE POLICY "Participants can clear their own thread"
ON public.conversation_participants FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

GRANT UPDATE ON public.conversation_participants TO authenticated;

-- 2. Blocks between users.
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT user_blocks_no_self CHECK (blocker_id <> blocked_id),
  CONSTRAINT user_blocks_pair_key UNIQUE (blocker_id, blocked_id)
);

CREATE INDEX IF NOT EXISTS user_blocks_blocker_idx ON public.user_blocks (blocker_id);
CREATE INDEX IF NOT EXISTS user_blocks_blocked_idx ON public.user_blocks (blocked_id);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read their own blocks" ON public.user_blocks;
CREATE POLICY "Users read their own blocks"
ON public.user_blocks FOR SELECT
TO authenticated
USING (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "Users block as themselves" ON public.user_blocks;
CREATE POLICY "Users block as themselves"
ON public.user_blocks FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "Users unblock themselves" ON public.user_blocks;
CREATE POLICY "Users unblock themselves"
ON public.user_blocks FOR DELETE
TO authenticated
USING (auth.uid() = blocker_id);

GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;

CREATE OR REPLACE FUNCTION public.is_blocked_pair(_a uuid, _b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_blocks
    WHERE (blocker_id = _a AND blocked_id = _b)
       OR (blocker_id = _b AND blocked_id = _a)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_blocked(_blocker uuid, _blocked uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE blocker_id = _blocker AND blocked_id = _blocked
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_blocked_pair(uuid, uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_blocked(uuid, uuid) TO authenticated, service_role;

-- No messages move between two users when one of them blocked the other.
DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages"
ON public.messages FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND is_active_user(auth.uid())
  AND is_conversation_participant(conversation_id, auth.uid())
  AND (recipient_id IS NULL OR NOT is_blocked_pair(auth.uid(), recipient_id))
);

-- A blocked user's messages stay hidden from the person who blocked them.
DROP POLICY IF EXISTS "Participants can read conversation messages" ON public.messages;
CREATE POLICY "Participants can read conversation messages"
ON public.messages FOR SELECT
TO authenticated
USING (
  is_conversation_participant(conversation_id, auth.uid())
  AND NOT public.has_blocked(auth.uid(), sender_id)
);

-- 3. Reports can point at the reported user, for chat reports.
ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS reported_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_reports_reported_user_id ON public.reports(reported_user_id);
