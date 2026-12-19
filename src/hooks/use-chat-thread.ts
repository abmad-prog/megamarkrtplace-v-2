import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { PublicSellerProfile, ReportReason } from "@/lib/marketplace";
import type { Tables } from "@/integrations/supabase/types";
import { groupConversations } from "@/lib/conversations";
import type { ConversationGroup } from "@/lib/conversations";
import {
  useChatPresence,
  useLastSeenHeartbeat,
  usePeerLastSeen,
  useTypingIndicator,
} from "@/lib/chat-presence";
import { useChatMessages, useChatPeers, useBlockedIds, useConversations } from "@/hooks/use-chat-data";
import type { ChatConversationRow } from "@/hooks/use-chat-data";
import { useChatActions } from "@/hooks/use-chat-actions";
import { useRelativeTime } from "@/hooks/use-relative-time";

export interface ChatThreadState {
  userId: string | null;
  unreadMessages: number;
  activeId: string | null;
  groups: Array<ConversationGroup>;
  peers: Map<string, PublicSellerProfile> | undefined;
  onlineUserIds: ReadonlySet<string>;
  blockedIds: Array<string>;
  activeConv: ChatConversationRow | null;
  peerId: string | null;
  peer: PublicSellerProfile | null;
  messages: Array<Tables<"messages">>;
  peerTyping: boolean;
  presenceText: string;
  reportOpen: boolean;
  sendingReport: boolean;
  reviewOpen: boolean;
  bottomRef: RefObject<HTMLDivElement | null>;
  hasMoreConversations: boolean;
  loadingMoreConversations: boolean;
  hasOlderMessages: boolean;
  loadingOlderMessages: boolean;
  loadMoreConversations: () => Promise<void>;
  loadOlderMessages: () => Promise<void>;
  setReportOpen: (open: boolean) => void;
  setReviewOpen: (open: boolean) => void;
  selectConversation: (conversationId: string | null) => void;
  sendMessage: (text: string) => Promise<void>;
  sendImage: (file: File) => Promise<void>;
  clearChat: () => Promise<void>;
  blockPeer: () => Promise<void>;
  unblockPeer: (userId: string) => Promise<void>;
  sendReport: (reason: ReportReason, details: string) => Promise<void>;
  notifyTyping: () => void;
  onReviewSaved: () => void;
}

/**
 * All state and queries of the chat screen, plus the actions it calls.
 * @param conversationId Conversation from the URL, when the user comes from a listing.
 * @returns The chat state and actions.
 */
export function useChatThread(conversationId: string | undefined): ChatThreadState {
  const { userId, unreadMessages, refreshUnreadCounts } = useAuth();
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(conversationId ?? null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (conversationId !== undefined) {
      setActiveId(conversationId);
    }
  }, [conversationId]);

  const conversationsQuery = useConversations(userId);
  const conversations = useMemo(
    () => conversationsQuery.data?.pages.flat() ?? [],
    [conversationsQuery.data],
  );
  const hasMoreConversations = conversationsQuery.hasNextPage ?? false;
  const loadingMoreConversations = conversationsQuery.isFetchingNextPage;
  const { data: blockedIds = [] } = useBlockedIds(userId);

  const blockedSet = new Set(blockedIds);
  const groups = groupConversations(conversations, userId).filter(
    (group) => !blockedSet.has(group.peerId),
  );
  const activeGroup =
    groups.find((group) => group.conversationIds.includes(activeId ?? "")) ?? null;
  const activeConv = conversations.find((conversation) => conversation.id === activeId) ?? null;
  const threadIds = useMemo(() => activeGroup?.conversationIds ?? [], [activeGroup]);
  const peerId = activeGroup?.peerId ?? null;

  // Presence is tracked for the open chat only. One channel per partner made
  // a long conversation list open dozens of live connections.
  // The list stays correct: a dot needs a presence channel, and partners are
  // not tracked until their chat is opened.
  const onlineUserIds = useChatPresence(userId, peerId === null ? [] : [peerId]);
  useLastSeenHeartbeat(userId);
  const peerLastSeen = usePeerLastSeen(peerId);
  const peerLastSeenText = useRelativeTime(peerLastSeen, lang);
  const { peerTyping, notifyTyping } = useTypingIndicator(userId, peerId, activeId);

  const peerIds = useMemo(
    () => [...groups.map((group) => group.peerId), ...blockedIds],
    [groups, blockedIds],
  );
  const { data: peers } = useChatPeers(userId, peerIds);
  const peer = peers?.get(peerId ?? "") ?? null;
  const messagesQuery = useChatMessages(threadIds);
  const messages = useMemo(
    () =>
      messagesQuery.data?.pages.flatMap((page) => page.messages).toSorted((a, b) => {
        const byDate = a.created_at.localeCompare(b.created_at);
        return byDate === 0 ? a.id.localeCompare(b.id) : byDate;
      }) ?? [],
    [messagesQuery.data],
  );
  const hasOlderMessages = messagesQuery.hasNextPage ?? false;
  const loadingOlderMessages = messagesQuery.isFetchingNextPage;

  // One live channel for the whole screen: new messages refresh the list and the badge.
  useEffect(() => {
    if (userId === null) {
      return () => {};
    }
    const channel = supabase
      .channel(`chat-tail-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["messages"] });
        void queryClient.invalidateQueries({ queryKey: ["conversations"] });
        void refreshUnreadCounts();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, refreshUnreadCounts, userId]);

  const visibleMessages = useMemo(() => {
    const clearedByConversation = new Map<string, string | null>();
    for (const conversation of conversations) {
      const mine = conversation.conversation_participants.find(
        (participant) => participant.user_id === userId,
      );
      clearedByConversation.set(conversation.id, mine?.cleared_at ?? null);
    }
    return messages.filter((message) => {
      const clearedAt = clearedByConversation.get(message.conversation_id) ?? null;
      return clearedAt === null || Date.parse(message.created_at) > Date.parse(clearedAt);
    });
  }, [conversations, messages, userId]);

  const prevVisibleCount = useRef(0);
  const prevActiveId = useRef<string | null>(conversationId ?? null);
  useEffect(() => {
    const activeChanged = activeId !== prevActiveId.current;
    if (activeChanged) {
      prevActiveId.current = activeId;
      prevVisibleCount.current = 0;
    }
    const grew = visibleMessages.length > prevVisibleCount.current;
    prevVisibleCount.current = visibleMessages.length;
    // Loading older messages must not jump to the bottom.
    if (loadingOlderMessages) {
      return;
    }
    if (activeChanged || grew) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeId, visibleMessages.length, loadingOlderMessages]);

  const markingReadRef = useRef(false);
  useEffect(() => {
    if (userId === null || threadIds.length === 0) {
      return () => {};
    }
    let cancelled = false;
    const markRead = async (): Promise<void> => {
      if (markingReadRef.current || document.visibilityState !== "visible") {
        return;
      }
      const hasUnread = messages.some((m) => m.recipient_id === userId && !m.is_read);
      if (!hasUnread) {
        return;
      }
      markingReadRef.current = true;
      try {
        await supabase
          .from("messages")
          .update({ is_read: true })
          .in("conversation_id", threadIds)
          .eq("recipient_id", userId)
          .eq("is_read", false);
        if (cancelled) {
          return;
        }
        await queryClient.invalidateQueries({ queryKey: ["messages"] });
        await queryClient.invalidateQueries({ queryKey: ["conversations"] });
        await refreshUnreadCounts();
      } finally {
        markingReadRef.current = false;
      }
    };
    void markRead();
    const onVisibilityChange = (): void => {
      void markRead();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [messages, queryClient, refreshUnreadCounts, threadIds, userId]);

  const actions = useChatActions({
    userId,
    activeId,
    peerId,
    adId: activeConv?.ad_id ?? null,
    threadIds,
    onSelect: setActiveId,
    onReportSent: () => {
      setReportOpen(false);
    },
  });

  function presenceText(): string {
    if (peerTyping) {
      return t("typingIndicator");
    }
    if (peerId !== null && onlineUserIds.has(peerId)) {
      return t("onlineNow");
    }
    if (peerLastSeenText !== null) {
      return `${t("lastSeen")} ${peerLastSeenText}`;
    }
    return "";
  }

  return {
    userId,
    hasMoreConversations,
    loadingMoreConversations,
    hasOlderMessages,
    loadingOlderMessages,
    loadMoreConversations: async () => {
      if (!conversationsQuery.hasNextPage || conversationsQuery.isFetchingNextPage) {
        return;
      }
      await conversationsQuery.fetchNextPage();
    },
    loadOlderMessages: async () => {
      if (!messagesQuery.hasNextPage || messagesQuery.isFetchingNextPage) {
        return;
      }
      await messagesQuery.fetchNextPage();
    },
    unreadMessages,
    activeId,
    groups,
    peers,
    onlineUserIds,
    blockedIds,
    activeConv,
    peerId,
    peer,
    messages: visibleMessages,
    peerTyping,
    presenceText: presenceText(),
    reportOpen,
    sendingReport: actions.sendingReport,
    reviewOpen,
    bottomRef,
    setReportOpen,
    setReviewOpen,
    selectConversation: setActiveId,
    sendMessage: actions.sendMessage,
    sendImage: actions.sendImage,
    clearChat: actions.clearChat,
    blockPeer: actions.blockPeer,
    unblockPeer: actions.unblockPeer,
    sendReport: actions.sendReport,
    notifyTyping,
    onReviewSaved: () => {
      if (peerId === null) {
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ["seller-stats", peerId] });
      void queryClient.invalidateQueries({ queryKey: ["seller-reviews", peerId] });
    },
  };
}
