import { Suspense, lazy, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Popover, PopoverTrigger } from "@/components/ui/popover";

const MessagesPopoverPanel = lazy(async () => {
  const mod = await import("./MessagesPopoverPanel");
  return { default: mod.MessagesPopoverPanel };
});

export function MessagesPopover(): React.JSX.Element {
  const { userId, unreadMessages } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function handleOpenConversation(latestId: string): void {
    setOpen(false);
    void navigate({ to: "/messages", search: { conversationId: latestId } });
  }

  function handleViewAll(): void {
    setOpen(false);
    void navigate({ to: "/messages" });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("messages")}
          className="relative p-2.5 rounded-full hover:bg-muted text-foreground/75"
        >
          <MessageCircle size={20} />
          {unreadMessages > 0 && (
            <span className="absolute top-1 end-1 min-w-4 h-4 px-1 rounded-full bg-brand-pink text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {unreadMessages > 9 ? "9+" : unreadMessages}
            </span>
          )}
        </button>
      </PopoverTrigger>
      {open && (
        <Suspense fallback={null}>
          <MessagesPopoverPanel userId={userId} onOpenConversation={handleOpenConversation} onViewAll={handleViewAll} />
        </Suspense>
      )}
    </Popover>
  );
}
