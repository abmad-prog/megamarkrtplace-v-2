import { useRef, useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";

const QUICK_REPLIES: ReadonlyArray<TranslationKey> = [
  "quickAvailable",
  "quickLastPrice",
  "quickDelivery",
  "quickPhotos",
];

interface ChatComposerProps {
  onSend: (text: string) => Promise<void>;
  onSendImage: (file: File) => Promise<void>;
  notifyTyping: () => void;
}

/**
 * Quick replies and the message input.
 * @param {ChatComposerProps} props Composer callbacks.
 * @param onSend Sends a text message.
 * @param onSendImage Sends an image message.
 * @param notifyTyping Tells the peer that the user is typing.
 * @returns The composer element.
 */
export function ChatComposer({
  onSend,
  onSendImage,
  notifyTyping,
}: ChatComposerProps): React.JSX.Element {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [quickRepliesOpen, setQuickRepliesOpen] = useState(true);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function submit(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (text.trim() === "" || sending) {
      return;
    }
    setSending(true);
    try {
      await onSend(text.trim());
      setText("");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {quickRepliesOpen && (
        <div className="px-3 pt-2 border-t border-border flex items-start gap-2">
          <div className="flex-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2 sm:overflow-x-auto">
            {QUICK_REPLIES.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setText(t(key));
                  inputRef.current?.focus();
                }}
                className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-[12px] font-medium text-muted-foreground text-start hover:text-brand-pink hover:border-brand-pink sm:w-auto sm:shrink-0 sm:py-1.5 sm:rounded-full sm:text-[11px] sm:text-center"
              >
                {t(key)}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={t("hideQuickReplies")}
            title={t("hideQuickReplies")}
            onClick={() => {
              setQuickRepliesOpen(false);
            }}
            className="shrink-0 mt-0.5 sm:mt-0 w-7 h-7 rounded-full bg-muted border border-border text-muted-foreground inline-flex items-center justify-center hover:text-brand-pink hover:border-brand-pink"
          >
            <X size={14} />
          </button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          void submit(e);
        }}
        className="p-3 border-t border-border flex items-center gap-2"
      >
        <label className="p-2.5 rounded-full bg-surface-soft hover:bg-accent cursor-pointer text-muted-foreground shrink-0">
          <ImagePlus size={18} />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file !== undefined) {
                void onSendImage(file);
              }
            }}
            className="hidden"
          />
        </label>
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            notifyTyping();
          }}
          placeholder={t("typeMessage")}
          className="flex-1 min-w-0 h-11 px-4 rounded-full bg-surface-soft border border-border text-sm outline-none focus:border-brand-pink"
        />
        <Button
          type="submit"
          disabled={sending}
          aria-label={t("send")}
          className="h-11 px-4 sm:px-5 rounded-full bg-brand-gradient text-primary-foreground text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 shrink-0"
        >
          <Send size={15} />
          <span className="hidden sm:inline">{t("send")}</span>
        </Button>
      </form>
    </>
  );
}
