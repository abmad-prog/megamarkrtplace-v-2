import { Suspense, lazy, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Bell } from "lucide-react";
import { Popover, PopoverTrigger } from "@/components/ui/popover";

const NotificationsPopoverPanel = lazy(async () => {
  const mod = await import("./NotificationsPopoverPanel");
  return { default: mod.NotificationsPopoverPanel };
});

export function NotificationsPopover(): React.JSX.Element {
  const { unreadNotifications } = useAuth();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("notifications")}
          className="relative p-2.5 rounded-full hover:bg-muted text-foreground/75"
        >
          <Bell size={20} />
          {unreadNotifications > 0 && (
            <span className="absolute top-1 end-1 min-w-4 h-4 px-1 rounded-full bg-status-error text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {unreadNotifications > 9 ? "9+" : unreadNotifications}
            </span>
          )}
        </button>
      </PopoverTrigger>
      {open && (
        <Suspense fallback={null}>
          <NotificationsPopoverPanel onClose={() => { setOpen(false); }} />
        </Suspense>
      )}
    </Popover>
  );
}
