import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { startChatWithSeller } from "@/lib/start-chat";

interface ContactProps {
  sellerId: string;
  adId: string | null;
}

export function SellerContact({
  sellerId,
  adId,
}: ContactProps): React.JSX.Element {
  const { userId } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);

  async function openChat(message: string): Promise<void> {
    if (userId === null) {
      void navigate({ to: "/login" });
      return;
    }
    setErrorText(null);
    setBusy(true);
    const result = await startChatWithSeller({ userId, sellerId, adId, message });
    setBusy(false);
    if ("conversationId" in result) {
      void navigate({ to: "/messages", search: { conversationId: result.conversationId } });
      return;
    }
    if (result.error === "unauthenticated") {
      void navigate({ to: "/login" });
      return;
    }
    setErrorText(t(result.error));
  }

  function handleChatClick(): void {
    if (userId === null) {
      void navigate({ to: "/login" });
      return;
    }
    if (adId === null || userId === sellerId) {
      void openChat("");
      return;
    }
    setDraft(t("quickAvailable"));
    setErrorText(null);
    setComposing(true);
  }

  return (
    <div className="space-y-3">
      {composing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim() === "") {
              return;
            }
            void openChat(draft);
          }}
          className="rounded-2xl border border-border bg-muted p-3 space-y-2"
        >
          <label className="block text-[11px] font-semibold text-muted-foreground">
            {t("chatWithSeller")}
          </label>
          <input
            // Focus the field as soon as the composer opens.
            autoFocus
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setErrorText(null);
            }}
            placeholder={t("typeMessage")}
            className="w-full h-11 px-4 rounded-xl bg-card border border-border text-sm outline-none focus:border-brand-pink"
          />
          <div className="flex gap-2">
            <Button type="submit" size="lg" className="flex-1" disabled={busy || draft.trim() === ""}>
              {busy ? <Loader2 className="animate-spin" /> : <Send />}
              {t("send")}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => {
                setComposing(false);
              }}
            >
              {t("cancel")}
            </Button>
          </div>
        </form>
      ) : (
        <Button size="lg" className="w-full" disabled={busy} onClick={handleChatClick}>
          {busy ? <Loader2 className="animate-spin" /> : <MessageCircle />}
          {t("chatWithSeller")}
        </Button>
      )}
      {errorText !== null && (
        <p role="alert" className="text-xs font-semibold text-destructive">
          {errorText}
        </p>
      )}
    </div>
  );
}
