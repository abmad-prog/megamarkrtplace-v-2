export interface ConversationSummary {
  id: string;
  updated_at: string;
  conversation_participants: Array<{ user_id: string }>;
}

export interface ConversationGroup {
  peerId: string;
  conversationIds: Array<string>;
  latestId: string;
  updatedAt: string;
}

export function groupConversations(
  conversations: Array<ConversationSummary>,
  userId: string | null,
): Array<ConversationGroup> {
  const groups = new Map<string, ConversationGroup>();
  for (const conversation of conversations) {
    const peer = conversation.conversation_participants.find(
      (participant) => participant.user_id !== userId,
    );
    if (peer === undefined) {
      continue;
    }
    const existing = groups.get(peer.user_id);
    if (existing === undefined) {
      groups.set(peer.user_id, {
        peerId: peer.user_id,
        conversationIds: [conversation.id],
        latestId: conversation.id,
        updatedAt: conversation.updated_at,
      });
    } else {
      existing.conversationIds.push(conversation.id);
      if (conversation.updated_at > existing.updatedAt) {
        existing.latestId = conversation.id;
        existing.updatedAt = conversation.updated_at;
      }
    }
  }
  return Array.from(groups.values()).toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
