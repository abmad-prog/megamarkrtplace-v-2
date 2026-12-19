import { BadgeCheck } from "lucide-react";
import { formatDateTime } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import type { Language } from "@/lib/i18n";
import type { ConversationGroup } from "@/lib/conversations";
import type { PublicSellerProfile } from "@/lib/marketplace";

interface ChatSidebarProps {
  activeId: string | null;
  hasMoreConversations: boolean;
  loadingMoreConversations: boolean;
  groups: ReadonlyArray<ConversationGroup>;
  peers: Map<string, PublicSellerProfile> | undefined;
  onlineUserIds: ReadonlySet<string>;
  blockedIds: ReadonlyArray<string>;
  unreadMessages: number;
  lang: Language;
  onSelect: (conversationId: string) => void;
  onUnblock: (userId: string) => void;
  onLoadMoreConversations: () => void;
}

/**
 * Conversation list, with the blocked users under it.
 * @param {ChatSidebarProps} props Component props.
 * @param activeId The activeId value.
 * @param hasMoreConversations The hasMoreConversations value.
 * @param loadingMoreConversations The loadingMoreConversations value.
 * @param groups The groups value.
 * @param peers The peers value.
 * @param onlineUserIds Handles the lineUserIds action.
 * @param blockedIds The blockedIds value.
 * @param unreadMessages The unreadMessages value.
 * @param lang The lang value.
 * @param onSelect Handles the Select action.
 * @param onUnblock Handles the Unblock action.
 * @param onLoadMoreConversations Handles the LoadMoreConversations action.
 * @returns The sidebar element.
 */
export function ChatSidebar({
  activeId,
  hasMoreConversations,
  loadingMoreConversations,
  groups,
  peers,
  onlineUserIds,
  blockedIds,
  unreadMessages,
  lang,
  onSelect,
  onUnblock,
  onLoadMoreConversations,
}: ChatSidebarProps): React.JSX.Element {
  const { t } = useI18n();

  return (
    <aside
      className={
        activeId === null
          ? "w-full sm:w-80 border-e border-border overflow-y-auto shrink-0"
          : "hidden sm:block sm:w-80 border-e border-border overflow-y-auto shrink-0"
      }
    >
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("messages")}
        </p>
        {unreadMessages > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-secondary text-brand-pink text-[10px] font-bold">
            {unreadMessages}
          </span>
        )}
      </div>
      {groups.length === 0 ? (
        <div className="p-6 text-center text-sm text-muted-foreground">
          {t("noConversations")}
        </div>
      ) : (
        groups.map((group) => {
          const itemPeer = peers?.get(group.peerId) ?? null;
          const selected = group.conversationIds.includes(activeId ?? "");
          const online = onlineUserIds.has(group.peerId);
          return (
            <button
              key={group.peerId}
              type="button"
              onClick={() => {
                onSelect(group.latestId);
              }}
              className={
                selected
                  ? "w-full text-start p-4 bg-secondary border-b border-border flex items-center gap-3"
                  : "w-full text-start p-4 hover:bg-surface-soft border-b border-border flex items-center gap-3"
              }
            >
              <div className="relative w-10 h-10 shrink-0">
                <div className="w-10 h-10 rounded-full bg-brand-gradient text-primary-foreground font-bold text-xs flex items-center justify-center overflow-hidden">
                  {itemPeer?.avatar !== null && itemPeer?.avatar !== undefined ? (
                    <img
                      src={itemPeer.avatar}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (itemPeer?.name ?? "U").slice(0, 2).toUpperCase()
                  )}
                </div>
                {online && (
                  <span className="absolute bottom-0 end-0 w-2.5 h-2.5 rounded-full bg-status-success border-2 border-card" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold flex items-center gap-1 min-w-0">
                  <span className="truncate">{itemPeer?.name ?? t("conversation")}</span>
                  {itemPeer?.is_verified === true && (
                    <BadgeCheck size={14} className="text-status-info shrink-0" />
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(group.updatedAt, "d MMM, HH:mm", lang)}
                </p>
              </div>
            </button>
          );
        })
      )}
      {hasMoreConversations && (
        <div className="p-4 border-t border-border">
          <button
            type="button"
            disabled={loadingMoreConversations}
            onClick={onLoadMoreConversations}
            className="w-full h-10 rounded-full border border-border bg-card hover:bg-muted text-sm font-semibold disabled:opacity-60"
          >
            {t("loadOlderMessages")}
          </button>
        </div>
      )}
      {blockedIds.length > 0 && (
        <div className="border-t border-border p-4 space-y-2">
          <p className="text-[11px] font-semibold text-muted-foreground">{t("blockedUsers")}</p>
          {blockedIds.map((blockedId) => (
            <div key={blockedId} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate">
                {peers?.get(blockedId)?.name ?? blockedId.slice(0, 8)}
              </span>
              <button
                type="button"
                onClick={() => {
                  onUnblock(blockedId);
                }}
                className="shrink-0 px-2.5 py-1 rounded-lg border border-border hover:bg-muted font-semibold"
              >
                {t("unblockUser")}
              </button>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
