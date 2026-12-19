import { lazy, Suspense, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useChatThread } from "@/hooks/use-chat-thread";
import { ChatConversationPanel } from "@/components/chat/ChatConversationPanel";
import { OrderSheet } from "@/components/delivery/OrderSheet";
import { ChatSidebar } from "@/components/chat/ChatSidebar";

const ChatReportDialog = lazy(async () => {
  const mod = await import("@/components/chat/ChatReportDialog");
  return { default: mod.ChatReportDialog };
});
const ReviewDialog = lazy(async () => {
  const mod = await import("@/components/ReviewDialog");
  return { default: mod.ReviewDialog };
});

// Body of the messages screen. Dialogs load only when opened.
export function MessagesBody({
  conversationId,
  embedded = false,
}: {
  conversationId: string | undefined;
  embedded?: boolean;
}): React.JSX.Element {
  const { lang, t } = useI18n();
  const chat = useChatThread(conversationId);
  const [orderAdId, setOrderAdId] = useState<string | null>(null);

  return (
    <div
      className={
        embedded
          ? "h-[calc(100vh-8rem)] min-h-[540px] flex flex-col bg-card rounded-3xl border border-border overflow-hidden"
          : "h-screen flex flex-col bg-surface-soft"
      }
    >
      {!embedded && (
        <header className="h-16 bg-card border-b border-border px-4 sm:px-6 flex items-center justify-between shrink-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-brand-pink"
          >
            <ArrowLeft size={17} /> {t("backToDashboard")}
          </Link>
          <h1 className="text-base font-bold truncate">{t("messages")}</h1>
          <div className="w-20" />
        </header>
      )}

      <div className="flex-1 min-h-0 flex max-w-7xl w-full mx-auto bg-card sm:border-x border-border">
        <ChatSidebar
          activeId={chat.activeId}
          groups={chat.groups}
          peers={chat.peers}
          onlineUserIds={chat.onlineUserIds}
          blockedIds={chat.blockedIds}
          unreadMessages={chat.unreadMessages}
          lang={lang}
          hasMoreConversations={chat.hasMoreConversations}
          loadingMoreConversations={chat.loadingMoreConversations}
          onSelect={chat.selectConversation}
          onUnblock={(id) => {
            void chat.unblockPeer(id);
          }}
          onLoadMoreConversations={() => {
            void chat.loadMoreConversations();
          }}
        />

        <section
          className={
            chat.activeId === null
              ? "hidden sm:flex flex-1 flex-col min-w-0"
              : "flex flex-1 flex-col min-w-0"
          }
        >
          {chat.activeId === null ? (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
              {t("selectConversation")}
            </div>
          ) : (
            <>
              <ChatConversationPanel
                conversation={chat.activeConv}
                peer={chat.peer}
                peerId={chat.peerId}
                presenceText={chat.presenceText}
                peerTyping={chat.peerTyping}
                messages={chat.messages}
                userId={chat.userId}
                bottomRef={chat.bottomRef}
                hasOlderMessages={chat.hasOlderMessages}
                loadingOlderMessages={chat.loadingOlderMessages}
                onLoadOlder={() => {
                  void chat.loadOlderMessages();
                }}
                onBack={() => {
                  chat.selectConversation(null);
                }}
                onClear={() => {
                  void chat.clearChat();
                }}
                onBlock={() => {
                  void chat.blockPeer();
                }}
                onReport={() => {
                  chat.setReportOpen(true);
                }}
                onReview={() => {
                  chat.setReviewOpen(true);
                }}
                onOrder={() => {
                  const adId = chat.activeConv?.ad_id ?? null;
                  if (adId !== null) {
                    setOrderAdId(adId);
                  }
                }}
                onSend={chat.sendMessage}
                onSendImage={chat.sendImage}
                notifyTyping={chat.notifyTyping}
              />
              {chat.reviewOpen && chat.userId !== null && chat.peerId !== null && (
                <Suspense fallback={null}>
                  <ReviewDialog
                    sellerId={chat.peerId}
                    buyerId={chat.userId}
                    adId={chat.activeConv?.ads?.id ?? null}
                    open={chat.reviewOpen}
                    onOpenChange={chat.setReviewOpen}
                    onSaved={chat.onReviewSaved}
                  />
                </Suspense>
              )}
              {chat.reportOpen && (
                <Suspense fallback={null}>
                  <ChatReportDialog
                    open={chat.reportOpen}
                    sending={chat.sendingReport}
                    onOpenChange={chat.setReportOpen}
                    onSubmit={chat.sendReport}
                  />
                </Suspense>
              )}
            </>
          )}
        </section>
      </div>
      <OrderSheet
        adId={orderAdId}
        open={orderAdId !== null}
        onOpenChange={(value) => {
          if (!value) {
            setOrderAdId(null);
          }
        }}
      />
    </div>
  );
}
