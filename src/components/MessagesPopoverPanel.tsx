import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { groupConversations } from "@/lib/conversations";
import { fetchPublicSellerProfiles } from "@/lib/marketplace";
import { relativeDate } from "@/lib/dates";
import { PopoverContent } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface MessagesPopoverPanelProps {
  userId: string | null;
  onOpenConversation: (latestId: string) => void;
  onViewAll: () => void;
}

export function MessagesPopoverPanel({ userId, onOpenConversation, onViewAll }: MessagesPopoverPanelProps): React.JSX.Element {
  const { unreadMessages } = useAuth();
  const { lang, t } = useI18n();

  const { data: conversations = [] } = useQuery({
    // Own key: this screen keeps a plain list, the chat screen keeps paged data.
    queryKey: ["conversations", userId, "preview"],
    queryFn: async () => {
      if (userId === null) {
        return [];
      }
      const { data, error } = await supabase
        .from("conversations")
        .select(
          "id, ad_id, updated_at, ads(id, title, images), conversation_participants(user_id, cleared_at)",
        )
        .order("updated_at", { ascending: false });
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? [];
    },
    enabled: userId !== null,
  });

  const { data: blockedIds = [] } = useQuery({
    queryKey: ["blocks", userId],
    queryFn: async (): Promise<Array<string>> => {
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

  const blockedSet = new Set(blockedIds);
  const groups = groupConversations(conversations, userId).filter(
    (group) => !blockedSet.has(group.peerId),
  );

  const peerIdsKey = groups.map((g) => g.peerId).join(",");
  const { data: peers } = useQuery({
    queryKey: ["chat-peers", userId, peerIdsKey],
    queryFn: () => fetchPublicSellerProfiles(groups.map((g) => g.peerId)),
    enabled: userId !== null && peerIdsKey !== "",
  });

  const { data: unreadConvoIds = [] } = useQuery({
    queryKey: ["unread-msg-convos", userId],
    queryFn: async (): Promise<Array<string>> => {
      if (userId === null) {
        return [];
      }
      const { data, error } = await supabase
        .from("messages")
        .select("conversation_id")
        .eq("recipient_id", userId)
        .eq("is_read", false);
      if (error !== null) {
        throw new Error(error.message);
      }
      return (data ?? []).map((row) => row.conversation_id);
    },
    enabled: userId !== null,
  });
  const unreadSet = new Set(unreadConvoIds);

  const recent = groups.slice(0, 6);

  return (
    <PopoverContent align="end" sideOffset={8} className="w-[360px] p-0">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <p className="font-bold text-sm">{t("messages")}</p>
        {unreadMessages > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-secondary text-brand-pink text-[10px] font-bold">
            {unreadMessages}
          </span>
        )}
      </div>
      <div className="max-h-[360px] overflow-y-auto">
        {recent.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            {t("noConversations")}
          </div>
        ) : (
          recent.map((group) => {
            const peer = peers?.get(group.peerId) ?? null;
            const unread = group.conversationIds.some((id) => unreadSet.has(id));
            return (
              <button
                key={group.peerId}
                type="button"
                onClick={() => {
                  onOpenConversation(group.latestId);
                }}
                className="w-full text-start p-3 hover:bg-surface-soft border-b border-border flex items-center gap-3"
              >
                <div className="relative w-9 h-9 shrink-0">
                  <Avatar className="w-9 h-9">
                    {peer?.avatar !== null && peer?.avatar !== undefined ? (
                      <AvatarImage src={peer.avatar} alt="" />
                    ) : null}
                    <AvatarFallback className="text-xs font-bold bg-brand-gradient text-primary-foreground">
                      {(peer?.name ?? "U").slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {unread && (
                    <span className="absolute top-0 end-0 w-2.5 h-2.5 rounded-full bg-brand-pink border-2 border-card" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate flex items-center gap-1">
                    <span className="truncate">{peer?.name ?? t("conversation")}</span>
                    {peer?.is_verified === true && (
                      <span className="text-status-info shrink-0">✓</span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {group.updatedAt === "" ? "" : relativeDate(group.updatedAt, lang)}
                  </p>
                </div>
                {unread && <span className="w-2 h-2 rounded-full bg-brand-pink shrink-0" />}
              </button>
            );
          })
        )}
      </div>
      <div className="p-2 border-t border-border">
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-center text-sm font-semibold text-brand-pink hover:bg-brand-pink/10"
          onClick={onViewAll}
        >
          {t("viewAll")} {t("messages")}
        </Button>
      </div>
    </PopoverContent>
  );
}
