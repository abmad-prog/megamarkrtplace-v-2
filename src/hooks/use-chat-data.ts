import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { InfiniteData, UseInfiniteQueryResult, UseQueryResult } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import type { Database, Tables } from "@/integrations/supabase/types";
import { fetchPublicSellerProfiles } from "@/lib/marketplace";
import type { PublicSellerProfile } from "@/lib/marketplace";

/** How many conversations and messages one chat screen loads at a time. */
const CONVERSATION_SELECT =
  "id, ad_id, updated_at, ads(id, user_id, title, images), conversation_participants(user_id, cleared_at)";
const CONVERSATION_PAGE_SIZE = 50;
const MESSAGE_PAGE_SIZE = 50;

type AdsRow = Database["public"]["Tables"]["ads"]["Row"];

/** One conversation row with the listing and the participants it needs. */
export interface ChatConversationRow {
  id: string;
  ad_id: string | null;
  updated_at: string;
  ads: Pick<AdsRow, "id" | "user_id" | "title" | "images"> | null;
  conversation_participants: Array<{ user_id: string; cleared_at: string | null }>;
}

export interface ChatMessagesPage {
  messages: Array<Tables<"messages">>;
  hasMore: boolean;
}

export interface MessageCursor {
  created_at: string;
  id: string;
}

export function useConversations(
  userId: string | null,
): UseInfiniteQueryResult<InfiniteData<Array<ChatConversationRow>>> {
  return useInfiniteQuery<Array<ChatConversationRow>, Error, InfiniteData<Array<ChatConversationRow>>, Array<string | null>, number>({
    queryKey: ["conversations", userId],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      if (userId === null) {
        return [];
      }
      const from = pageParam * CONVERSATION_PAGE_SIZE;
      const { data, error } = await supabase
        .from("conversations")
        .select(CONVERSATION_SELECT)
        .order("updated_at", { ascending: false })
        .range(from, from + CONVERSATION_PAGE_SIZE - 1);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? [];
    },
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.length === CONVERSATION_PAGE_SIZE ? lastPageParam + 1 : undefined,
    enabled: userId !== null,
  });
}

export function useBlockedIds(userId: string | null): UseQueryResult<Array<string>> {
  return useQuery<Array<string>>({
    queryKey: ["blocks", userId],
    queryFn: async () => {
      if (userId === null) {
        return [];
      }
      const { data, error } = await supabase
        .from("user_blocks")
        .select("blocked_id")
        .eq("blocker_id", userId);
      if (error !== null) {
        throw new Error(error.message);
      }
      return (data ?? []).map((row) => row.blocked_id);
    },
    enabled: userId !== null,
  });
}

export function useChatPeers(
  userId: string | null,
  userIds: ReadonlyArray<string>,
): UseQueryResult<Map<string, PublicSellerProfile>> {
  const peerIdsKey = userIds.join(",");
  return useQuery<Map<string, PublicSellerProfile>>({
    queryKey: ["chat-peers", userId, peerIdsKey],
    queryFn: () => fetchPublicSellerProfiles([...userIds]),
    enabled: peerIdsKey !== "",
  });
}

export function useChatMessages(
  threadIds: ReadonlyArray<string>,
): UseInfiniteQueryResult<InfiniteData<ChatMessagesPage>> {
  const threadKey = threadIds.join(",");
  return useInfiniteQuery<ChatMessagesPage, Error, InfiniteData<ChatMessagesPage>, Array<string>, MessageCursor | undefined>({
    queryKey: ["messages", threadKey],
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => {
      if (threadKey === "") {
        return { messages: [], hasMore: false };
      }
      // Newest page only, then flipped for display: a long thread stays light.
      // One extra row tells us whether an older page exists.
      let query = supabase
        .from("messages")
        .select("*")
        .in("conversation_id", threadKey.split(","))
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(MESSAGE_PAGE_SIZE + 1);
      if (pageParam !== undefined) {
        query = query.or(
          `created_at.lt.${pageParam.created_at},and(created_at.eq.${pageParam.created_at},id.lt.${pageParam.id})`,
        );
      }
      const { data, error } = await query;
      if (error !== null) {
        throw new Error(error.message);
      }
      const rows = data ?? [];
      const page = rows.slice(0, MESSAGE_PAGE_SIZE);
      return { messages: page.toReversed(), hasMore: rows.length > MESSAGE_PAGE_SIZE };
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || lastPage.messages.length === 0) {
        return null;
      }
      const first = lastPage.messages[0];
      return first === undefined ? undefined : { created_at: first.created_at, id: first.id };
    },
    enabled: threadKey !== "",
  });
}
