import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { uploadPrivateChatFile } from "@/lib/marketplace";
import type { ReportReason } from "@/lib/marketplace";

interface ChatActionsArgs {
  userId: string | null;
  activeId: string | null;
  peerId: string | null;
  adId: string | null;
  threadIds: ReadonlyArray<string>;
  onSelect: (conversationId: string | null) => void;
  onReportSent: () => void;
}

export interface ChatActions {
  sendingReport: boolean;
  sendMessage: (content: string) => Promise<void>;
  sendImage: (file: File) => Promise<void>;
  clearChat: () => Promise<void>;
  blockPeer: () => Promise<void>;
  unblockPeer: (userId: string) => Promise<void>;
  sendReport: (reason: ReportReason, details: string) => Promise<void>;
}

/**
 * Write actions of the chat screen, each one with its own error message.
 * @param {ChatActionsArgs} props Component props.
 * @param userId Current user id.
 * @param activeId Active conversation id.
 * @param peerId Peer user id.
 * @param adId Related listing id.
 * @param threadIds Known conversation ids.
 * @param onSelect Select a conversation.
 * @param onReportSent Called after a report is sent.
 * @returns The actions the chat screen calls.
 */
export function useChatActions({
  userId,
  activeId,
  peerId,
  adId,
  threadIds,
  onSelect,
  onReportSent,
}: ChatActionsArgs): ChatActions {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [sendingReport, setSendingReport] = useState(false);

  async function refreshChat(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: ["messages"] });
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
  }

  async function sendMessage(content: string): Promise<void> {
    if (userId === null || activeId === null || content === "") {
      return;
    }
    const { error } = await supabase.from("messages").insert({
      conversation_id: activeId,
      sender_id: userId,
      recipient_id: peerId,
      content,
    });
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    void refreshChat();
  }

  async function sendImage(file: File): Promise<void> {
    if (userId === null || activeId === null) {
      return;
    }
    try {
      const storagePath = await uploadPrivateChatFile(userId, file);
      const { error } = await supabase.from("messages").insert({
        conversation_id: activeId,
        sender_id: userId,
        recipient_id: peerId,
        media_url: storagePath,
        media_type: "IMAGE",
      });
      if (error !== null) {
        throw new Error(error.message);
      }
      void refreshChat();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("couldNotSendPhoto"));
    }
  }

  async function clearChat(): Promise<void> {
    if (userId === null || threadIds.length === 0) {
      return;
    }
    if (!window.confirm(t("clearChatConfirm"))) {
      return;
    }
    const { error } = await supabase
      .from("conversation_participants")
      .update({ cleared_at: new Date().toISOString() })
      .in("conversation_id", [...threadIds])
      .eq("user_id", userId);
    if (error !== null) {
      toast.error(t("clearChatFailed"));
      return;
    }
    await refreshChat();
    toast.success(t("chatCleared"));
  }

  async function blockPeer(): Promise<void> {
    if (userId === null || peerId === null) {
      return;
    }
    if (!window.confirm(t("blockConfirm"))) {
      return;
    }
    const { error } = await supabase
      .from("user_blocks")
      .insert({ blocker_id: userId, blocked_id: peerId });
    if (error !== null) {
      toast.error(t("blockFailed"));
      return;
    }
    onSelect(null);
    await queryClient.invalidateQueries({ queryKey: ["blocks"] });
    await refreshChat();
    toast.success(t("userBlocked"));
  }

  async function unblockPeer(blockedId: string): Promise<void> {
    if (userId === null) {
      return;
    }
    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", userId)
      .eq("blocked_id", blockedId);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["blocks"] });
    toast.success(t("userUnblocked"));
  }

  async function sendReport(reason: ReportReason, details: string): Promise<void> {
    if (userId === null || peerId === null) {
      return;
    }
    setSendingReport(true);
    const { error } = await supabase.from("reports").insert({
      reported_by_id: userId,
      reported_user_id: peerId,
      ad_id: adId,
      reason,
      description: details.trim() === "" ? null : details.trim(),
    });
    setSendingReport(false);
    if (error !== null) {
      toast.error(t("reportFailed"));
      return;
    }
    onReportSent();
    toast.success(t("reportSent"));
  }

  return {
    sendingReport,
    sendMessage,
    sendImage,
    clearChat,
    blockPeer,
    unblockPeer,
    sendReport,
  };
}
