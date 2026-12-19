import type { RefObject } from "react";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { ChatThreadHeader } from "@/components/chat/ChatThreadHeader";
import { useI18n } from "@/lib/i18n";
import type { PublicSellerProfile } from "@/lib/marketplace";
import type { ChatConversationRow } from "@/hooks/use-chat-data";
import type { Tables } from "@/integrations/supabase/types";

interface ChatConversationPanelProps {
  conversation: ChatConversationRow | null;
  peer: PublicSellerProfile | null;
  peerId: string | null;
  presenceText: string;
  peerTyping: boolean;
  messages: ReadonlyArray<Tables<"messages">>;
  userId: string | null;
  hasOlderMessages: boolean;
  loadingOlderMessages: boolean;
  onLoadOlder: () => void;
  bottomRef: RefObject<HTMLDivElement | null>;
  onBack: () => void;
  onClear: () => void;
  onBlock: () => void;
  onReport: () => void;
  onReview: () => void;
  onOrder: () => void;
  onSend: (text: string) => Promise<void>;
  onSendImage: (file: File) => Promise<void>;
  notifyTyping: () => void;
}

/**
 * The open conversation: header, review banner, messages and input.
 * @param {ChatConversationPanelProps} props Component props.
 * @param conversation The conversation value.
 * @param peer The peer value.
 * @param peerId The peerId value.
 * @param presenceText The presenceText value.
 * @param peerTyping The peerTyping value.
 * @param messages The messages value.
 * @param userId The userId value.
 * @param hasOlderMessages The hasOlderMessages value.
 * @param loadingOlderMessages The loadingOlderMessages value.
 * @param onLoadOlder Handles the LoadOlder action.
 * @param bottomRef The bottomRef value.
 * @param onBack Handles the Back action.
 * @param onClear Handles the Clear action.
 * @param onBlock Handles the Block action.
 * @param onReport Handles the Report action.
 * @param onReview Handles the Review action.
 * @param onOrder Handles the Order action.
 * @param onSend Handles the Send action.
 * @param onSendImage Handles the SendImage action.
 * @param notifyTyping The notifyTyping value.
 * @returns The conversation panel.
 */
export function ChatConversationPanel({
  conversation,
  peer,
  peerId,
  presenceText,
  peerTyping,
  messages,
  userId,
  hasOlderMessages,
  loadingOlderMessages,
  onLoadOlder,
  bottomRef,
  onBack,
  onClear,
  onBlock,
  onReport,
  onReview,
  onOrder,
  onSend,
  onSendImage,
  notifyTyping,
}: ChatConversationPanelProps): React.JSX.Element {
  const { t } = useI18n();
  const ad = conversation?.ads ?? null;
  const canOrder = ad !== null && userId !== null && userId !== ad.user_id;

  return (
    <>
      <ChatThreadHeader
        peer={peer}
        ad={ad}
        presenceText={presenceText}
        onOrder={canOrder ? onOrder : undefined}
        onBack={onBack}
        onClear={onClear}
        onBlock={onBlock}
        onReport={onReport}
      />
      {peerId !== null && (
        <div className="mx-3 sm:mx-5 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
          <p className="text-xs text-muted-foreground">{t("reviewBannerQuestion")}</p>
          <button
            type="button"
            onClick={onReview}
            className="shrink-0 rounded-full border border-brand-pink px-3 py-1 text-[11px] font-semibold text-brand-pink hover:bg-brand-pink/10"
          >
            {t("reviewBannerCta")}
          </button>
        </div>
      )}
      <ChatMessageList
        messages={messages}
        userId={userId}
        hasOlderMessages={hasOlderMessages}
        loadingOlderMessages={loadingOlderMessages}
        onLoadOlder={onLoadOlder}
        peerTyping={peerTyping}
        bottomRef={bottomRef}
      />
      <ChatComposer onSend={onSend} onSendImage={onSendImage} notifyTyping={notifyTyping} />
    </>
  );
}
