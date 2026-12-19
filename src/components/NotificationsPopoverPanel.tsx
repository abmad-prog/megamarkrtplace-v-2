import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { Bell, CheckCheck, Heart, Megaphone, Tag, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { NotificationRow } from "@/lib/marketplace";
import { relativeDate } from "@/lib/dates";
import { PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

const adIdSchema = z.object({ ad_id: z.uuid() });

function iconFor(type: string): React.JSX.Element {
  switch (type) {
    case "MESSAGE":
      return <Bell size={16} className="text-status-info" />;
    case "ACCOUNT":
      return <Bell size={16} className="text-status-success" />;
    case "FAVORITE":
      return <Heart size={16} className="text-brand-pink" />;
    case "FOLLOW":
      return <UserPlus size={16} className="text-status-info" />;
    case "LISTING_UPDATE":
      return <Tag size={16} className="text-status-warning" />;
    case "ADMIN_ANNOUNCEMENT":
      return <Megaphone size={16} className="text-brand-purple" />;
    default:
      return <Bell size={16} className="text-muted-foreground" />;
  }
}

function notificationTitle(
  notification: NotificationRow,
  t: ReturnType<typeof useI18n>["t"],
): string {
  if (notification.type === "FOLLOW") {
    const parsed = z
      .object({ follower_name: z.string().min(1).optional() })
      .safeParse(notification.metadata);
    const name = parsed.success ? parsed.data.follower_name : undefined;
    return name === undefined ? t("newFollowerBodyUnknown") : t("newFollowerBody", { name });
  }
  return notification.title;
}

interface NotificationsPopoverPanelProps {
  onClose: () => void;
}

export function NotificationsPopoverPanel({
  onClose,
}: NotificationsPopoverPanelProps): React.JSX.Element {
  const { userId, refreshUnreadCounts } = useAuth();
  const { lang, t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: items = [] } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: async (): Promise<Array<NotificationRow>> => {
      if (userId === null) {
        return [];
      }
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .neq("type", "MESSAGE")
        .order("created_at", { ascending: false })
        .limit(7);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? [];
    },
    enabled: userId !== null,
  });

  async function markAllRead(): Promise<void> {
    if (userId === null) {
      return;
    }
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    await refreshUnreadCounts();
    toast.success(t("allMarkedRead"));
  }

  async function handleClick(notification: NotificationRow): Promise<void> {
    onClose();
    if (!notification.is_read) {
      await supabase.from("notifications").update({ is_read: true }).eq("id", notification.id);
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      await refreshUnreadCounts();
    }
    const parsed = adIdSchema.safeParse(notification.metadata);
    if (parsed.success) {
      void navigate({ to: "/ads/$id", params: { id: parsed.data.ad_id } });
    } else {
      void navigate({ to: "/notifications" });
    }
  }

  function viewAll(): void {
    onClose();
    void navigate({ to: "/notifications" });
  }

  return (
    <PopoverContent align="end" sideOffset={8} className="w-[380px] p-0">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <p className="font-bold text-sm">{t("notifications")}</p>
        {items.some((n) => !n.is_read) && (
          <button
            type="button"
            onClick={() => {
              void markAllRead();
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-pink hover:underline"
          >
            <CheckCheck size={14} /> {t("markAllRead")}
          </button>
        )}
      </div>
      <div className="max-h-[400px] overflow-y-auto">
        {items.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">{t("allCaughtUp")}</div>
        ) : (
          items.map((notification) => (
            <button
              key={notification.id}
              type="button"
              onClick={() => {
                void handleClick(notification);
              }}
              className={
                notification.is_read
                  ? "w-full text-start p-3 hover:bg-surface-soft border-b border-border flex items-start gap-3"
                  : "w-full text-start p-3 bg-secondary border-b border-border flex items-start gap-3"
              }
            >
              <span className="shrink-0 mt-0.5">{iconFor(notification.type)}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold truncate">{notificationTitle(notification, t)}</p>
                {notification.body !== "" && notification.body !== null && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    {notification.body}
                  </p>
                )}
                <p className="text-[10px] text-muted-foreground mt-1">
                  {relativeDate(notification.created_at, lang)}
                </p>
              </div>
              {!notification.is_read && (
                <span className="w-2 h-2 rounded-full bg-status-error shrink-0 mt-1.5" />
              )}
            </button>
          ))
        )}
      </div>
      <div className="p-2 border-t border-border">
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-center text-sm font-semibold text-brand-pink hover:bg-brand-pink/10"
          onClick={viewAll}
        >
          {t("viewAll")} {t("notifications")}
        </Button>
      </div>
    </PopoverContent>
  );
}
