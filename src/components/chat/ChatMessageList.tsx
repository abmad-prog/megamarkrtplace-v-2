import type { RefObject } from "react";
import { Check, CheckCheck } from "lucide-react";
import { ChatAttachment } from "@/components/chat/ChatAttachment";
import { formatDateTime } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import type { Tables } from "@/integrations/supabase/types";

interface ChatMessageListProps {
  messages: ReadonlyArray<Tables<"messages">>;
  userId: string | null;
  hasOlderMessages: boolean;
  loadingOlderMessages: boolean;
  onLoadOlder: () => void;
  peerTyping: boolean;
  bottomRef: RefObject<HTMLDivElement | null>;
}

/**
 * The messages of the open conversation, oldest first.
 * @param {ChatMessageListProps} props Component props.
 * @param messages The messages value.
 * @param userId The userId value.
 * @param hasOlderMessages The hasOlderMessages value.
 * @param loadingOlderMessages The loadingOlderMessages value.
 * @param onLoadOlder Handles the LoadOlder action.
 * @param peerTyping The peerTyping value.
 * @param bottomRef The bottomRef value.
 * @returns The message list.
 */
export function ChatMessageList({
  messages,
  userId,
  hasOlderMessages,
  loadingOlderMessages,
  onLoadOlder,
  peerTyping,
  bottomRef,
}: ChatMessageListProps): React.JSX.Element {
  const { lang, t } = useI18n();

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-surface-soft">
      {hasOlderMessages && (
        <div className="flex justify-center pb-1">
          <button
            type="button"
            disabled={loadingOlderMessages}
            onClick={onLoadOlder}
            className="h-9 px-5 rounded-full border border-border bg-card hover:bg-muted text-xs font-semibold disabled:opacity-60"
          >
            {t("loadOlderMessages")}
          </button>
        </div>
      )}
      {messages.length === 0 && (
        <p className="text-center text-xs text-muted-foreground py-6">{t("noMessagesYet")}</p>
      )}
      {messages.map((msg) => {
        const mine = msg.sender_id === userId;
        return (
          <div key={msg.id} className={mine ? "flex justify-end" : "flex justify-start"}>
            <div
              className={
                mine
                  ? "max-w-[80%] rounded-3xl rounded-ee-md px-4 py-2.5 bg-brand-gradient text-primary-foreground text-sm shadow-card"
                  : "max-w-[80%] rounded-3xl rounded-es-md px-4 py-2.5 bg-card border border-border text-foreground text-sm shadow-card"
              }
            >
              {msg.media_url !== null && <ChatAttachment mediaUrl={msg.media_url} />}
              {msg.content !== null && <p className="whitespace-pre-wrap">{msg.content}</p>}
              <p className="text-[10px] opacity-70 mt-1 flex items-center justify-end gap-1">
                {formatDateTime(msg.created_at, "HH:mm", lang)}
                {mine &&
                  (msg.is_read ? (
                    <CheckCheck size={13} className="text-status-info" aria-label={t("readReceipt")} />
                  ) : (
                    <Check size={13} className="opacity-70" aria-label={t("sentReceipt")} />
                  ))}
              </p>
            </div>
          </div>
        );
      })}
      {peerTyping && (
        <div className="flex justify-start">
          <div className="rounded-2xl px-4 py-2.5 bg-card border border-border text-xs text-muted-foreground animate-pulse">
            {t("typingIndicator")}
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
