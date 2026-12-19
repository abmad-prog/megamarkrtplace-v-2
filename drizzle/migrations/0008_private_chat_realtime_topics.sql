-- Private Realtime channels for chat presence and typing.
-- Only the two users of a pair, or the participants of a conversation, may join.
CREATE OR REPLACE FUNCTION public.can_join_chat_topic(_topic text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  parts text[];
  first_id uuid;
  second_id uuid;
  me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN
    RETURN false;
  END IF;

  IF _topic LIKE 'chat-typing:%' THEN
    BEGIN
      first_id := substring(_topic from 13)::uuid;
    EXCEPTION WHEN others THEN
      RETURN false;
    END;
    RETURN EXISTS (
      SELECT 1
      FROM public.conversation_participants
      WHERE conversation_id = first_id AND user_id = me
    );
  END IF;

  IF _topic LIKE 'chat-presence:%' THEN
    parts := string_to_array(_topic, ':');
    IF coalesce(array_length(parts, 1), 0) <> 3 THEN
      RETURN false;
    END IF;
    BEGIN
      first_id := parts[2]::uuid;
      second_id := parts[3]::uuid;
    EXCEPTION WHEN others THEN
      RETURN false;
    END;
    IF me NOT IN (first_id, second_id) THEN
      RETURN false;
    END IF;
    RETURN EXISTS (
      SELECT 1
      FROM public.conversation_participants mine
      JOIN public.conversation_participants theirs
        ON theirs.conversation_id = mine.conversation_id
      WHERE mine.user_id = me
        AND theirs.user_id = CASE WHEN first_id = me THEN second_id ELSE first_id END
    );
  END IF;

  RETURN false;
END $$;

REVOKE EXECUTE ON FUNCTION public.can_join_chat_topic(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_join_chat_topic(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Chat partners read chat topics" ON realtime.messages;
CREATE POLICY "Chat partners read chat topics"
ON realtime.messages
FOR SELECT
TO authenticated
USING (public.can_join_chat_topic(realtime.topic()));

DROP POLICY IF EXISTS "Chat partners write chat topics" ON realtime.messages;
CREATE POLICY "Chat partners write chat topics"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (public.can_join_chat_topic(realtime.topic()));
