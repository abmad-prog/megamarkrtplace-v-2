import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { REALTIME_SUBSCRIBE_STATES } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const typingMessageSchema = z.object({ payload: z.object({ user_id: z.string() }) });

interface TypingBroadcastMessage {
  payload?: { user_id?: string };
}

interface TypingIndicatorState {
  peerTyping: boolean;
  notifyTyping: () => void;
}

const TYPING_THROTTLE_MS = 900;
const TYPING_CLEAR_MS = 2000;
const HEARTBEAT_MS = 60_000;

async function ensureRealtimeAuth(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token !== undefined) {
    void supabase.realtime.setAuth(token);
  }
}

function createPresenceChannel(
  userId: string,
  peerId: string,
  isCancelled: () => boolean,
  onSync: (peerId: string, online: boolean) => void,
): ReturnType<typeof supabase.channel> {
  const channel = supabase.channel(`chat-presence:${[userId, peerId].toSorted().join(":")}`, {
    config: { private: true, presence: { key: userId } },
  });
  channel.on("presence", { event: "sync" }, () => {
    if (isCancelled()) {
      return;
    }
    onSync(peerId, Object.hasOwn(channel.presenceState(), peerId));
  });
  void channel.subscribe((status) => {
    if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
      void channel.track({ user_id: userId, online_at: new Date().toISOString() });
    }
  });
  return channel;
}

/**
 * Track this user in one presence channel per chat partner, so no one can list
 * all online users. A pair channel name is built from the two user ids.
 * @param userId Signed-in user id.
 * @param peerIds Chat partners of the open conversation list.
 * @returns Ids of the chat partners that are online now.
 */
export function useChatPresence(
  userId: string | null,
  peerIds: ReadonlyArray<string>,
): ReadonlySet<string> {
  const [onlineUserIds, setOnlineUserIds] = useState<ReadonlySet<string>>(new Set());
  const peerKey = peerIds.filter((peerId) => peerId !== userId).join(",");

  useEffect(() => {
    if (userId === null || peerKey === "") {
      setOnlineUserIds(new Set());
      return () => {};
    }
    let cancelled = false;
    const channels: Array<ReturnType<typeof supabase.channel>> = [];
    const setup = async (): Promise<void> => {
      await ensureRealtimeAuth();
      if (cancelled) {
        return;
      }
      channels.push(
        ...Array.from(new Set(peerKey.split(",")), (peerId) =>
          createPresenceChannel(userId, peerId, () => cancelled, (id, peerOnline) => {
            setOnlineUserIds((previous) => {
              const next = new Set(previous);
              if (peerOnline) {
                next.add(id);
              } else {
                next.delete(id);
              }
              return next;
            });
          }),
        ),
      );
    };
    void setup();

    return () => {
      cancelled = true;
      for (const channel of channels) {
        void supabase.removeChannel(channel);
      }
    };
  }, [peerKey, userId]);

  return onlineUserIds;
}

/**
 * Write the current user's last seen time now, then every minute while the tab is visible.
 * @param userId Signed-in user id.
 * @returns Nothing.
 */
export function useLastSeenHeartbeat(userId: string | null): void {
  useEffect(() => {
    if (userId === null) {
      return () => {};
    }
    const touch = async (): Promise<void> => {
      await supabase
        .from("profiles")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", userId);
    };
    void touch();
    const timer = window.setInterval(() => {
      void touch();
    }, HEARTBEAT_MS);
    const onVisibilityChange = (): void => {
      if (document.visibilityState === "visible") {
        void touch();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [userId]);
}

/**
 * Read the peer's last seen time. The database returns it only to chat partners.
 * @param peerId Other user id.
 * @returns The last seen timestamp, or null.
 */
export function usePeerLastSeen(peerId: string | null): string | null {
  const { data } = useQuery({
    queryKey: ["chat-peer-last-seen", peerId],
    queryFn: async () => {
      if (peerId === null) {
        return null;
      }
      const { data: lastSeen, error } = await supabase.rpc("get_chat_peer_last_seen", {
        _peer_id: peerId,
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      return lastSeen;
    },
    enabled: peerId !== null,
    refetchInterval: HEARTBEAT_MS,
  });
  return data ?? null;
}

/**
 * Manage the "typing now" signal for one conversation.
 * @param userId Signed-in user id.
 * @param peerId Other user id.
 * @param conversationId Open conversation id.
 * @returns Whether the peer types, and a function to call on each keystroke.
 */
export function useTypingIndicator(
  userId: string | null,
  peerId: string | null,
  conversationId: string | null,
): TypingIndicatorState {
  const [peerTyping, setPeerTyping] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const lastSentRef = useRef(0);

  useEffect(() => {
    setPeerTyping(false);
    lastSentRef.current = 0;
    if (userId === null || peerId === null || conversationId === null) {
      return () => {};
    }
    let cancelled = false;
    const channel = supabase.channel(`chat-typing:${conversationId}`, {
      config: { private: true, broadcast: { self: false } },
    });
    channel.on("broadcast", { event: "typing" }, (message: TypingBroadcastMessage) => {
      const parsed = typingMessageSchema.safeParse(message);
      if (!parsed.success || parsed.data.payload.user_id !== peerId) {
        return;
      }
      setPeerTyping(true);
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
      clearTimerRef.current = window.setTimeout(() => {
        setPeerTyping(false);
      }, TYPING_CLEAR_MS);
    });
    const subscribe = async (): Promise<void> => {
      await ensureRealtimeAuth();
      if (!cancelled) {
        channel.subscribe();
      }
    };
    void subscribe();
    channelRef.current = channel;
    return () => {
      cancelled = true;
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
      setPeerTyping(false);
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [conversationId, peerId, userId]);

  const notifyTyping = useCallback(() => {
    const channel = channelRef.current;
    if (channel === null || userId === null) {
      return;
    }
    const now = Date.now();
    if (now - lastSentRef.current < TYPING_THROTTLE_MS) {
      return;
    }
    lastSentRef.current = now;
    void channel.send({ type: "broadcast", event: "typing", payload: { user_id: userId } });
  }, [userId]);

  return { peerTyping, notifyTyping };
}
