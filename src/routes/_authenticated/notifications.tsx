import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Check,
  CheckCheck,
  Heart,
  Megaphone,
  MessageCircle,
  Shield,
  Tag,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useAuth } from "@/lib/auth";
import { relativeDate } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import type { NotificationRow } from "@/lib/marketplace";

function notificationsOptions(userId: string) {
  return queryOptions({
    queryKey: ["notifications", userId],
    queryFn: async (): Promise<Array<NotificationRow>> => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .neq("type", "MESSAGE")
        .order("created_at", { ascending: false });
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? [];
    },
    enabled: userId !== "",
  });
}

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — MEGA Marketplace" },
      { name: "description", content: "Stay updated on messages, favorites, and listing alerts." },
      { property: "og:title", content: "Notifications — MEGA Marketplace" },
      { property: "og:description", content: "Your MEGA Marketplace notifications." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      return;
    }
    await context.queryClient.query({ ...notificationsOptions(data.user.id), staleTime: "static" });
  },
  component: NotificationsPage,
});

function iconFor(type: string): React.JSX.Element {
  switch (type) {
    case "MESSAGE":
      return <MessageCircle size={17} />;
    case "FAVORITE":
      return <Heart size={17} />;
    case "FOLLOW":
      return <UserPlus size={17} />;
    case "LISTING_UPDATE":
      return <Tag size={17} />;
    case "ADMIN_ANNOUNCEMENT":
      return <Megaphone size={17} />;
    case "ACCOUNT":
      return <Shield size={17} />;
    default:
      return <Bell size={17} />;
  }
}

function iconTone(type: string): string {
  switch (type) {
    case "MESSAGE":
      return "bg-status-info/12 text-status-info";
    case "FAVORITE":
      return "bg-brand-pink/10 text-brand-pink";
    case "FOLLOW":
      return "bg-status-info/12 text-status-info";
    case "LISTING_UPDATE":
      return "bg-status-warning/12 text-status-warning";
    case "ADMIN_ANNOUNCEMENT":
      return "bg-brand-purple/12 text-brand-purple";
    case "ACCOUNT":
      return "bg-status-success/12 text-status-success";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function NotificationsPage(): React.JSX.Element {
  const { userId, refreshUnreadCounts } = useAuth();
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: items = [], isLoading: notificationsLoading } = useQuery(
    notificationsOptions(userId ?? ""),
  );

  const unreadCount = items.filter((n) => !n.is_read).length;
  const visible = filter === "unread" ? items.filter((n) => !n.is_read) : items;

  async function refresh(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    await refreshUnreadCounts();
  }

  async function markOneRead(id: string): Promise<void> {
    setBusyId(id);
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    setBusyId(null);
    if (error !== null) {
      toast.error(t("notificationUpdateFailed"));
      return;
    }
    await refresh();
    toast.success(t("notificationMarkReadSuccess"));
  }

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
      toast.error(t("notificationUpdateFailed"));
      return;
    }
    await refresh();
    toast.success(t("allMarkedRead"));
  }

  async function deleteOne(id: string): Promise<void> {
    setBusyId(id);
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    setBusyId(null);
    if (error !== null) {
      toast.error(t("notificationDeleteFailed"));
      return;
    }
    await refresh();
    toast.success(t("notificationDeleted"));
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{t("notifications")}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t("notificationsSubtitle")}</p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-muted"
            >
              <CheckCheck size={15} /> {t("markAllRead")}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setFilter("all");
            }}
            className={
              filter === "all"
                ? "px-4 py-2 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold"
                : "px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-muted-foreground hover:text-foreground"
            }
          >
            {t("statusAll")} ({items.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter("unread");
            }}
            className={
              filter === "unread"
                ? "px-4 py-2 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold"
                : "px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-muted-foreground hover:text-foreground"
            }
          >
            {t("notificationsUnreadFilter")} ({unreadCount})
          </button>
        </div>

        {notificationsLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-2">
            <Bell size={28} className="mx-auto text-muted-foreground" />
            <p className="font-bold">
              {filter === "unread" ? t("notificationEmptyUnread") : t("allCaughtUp")}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visible.map((n) => {
              const copy = notificationText(n, t);
              return (
                <div
                  key={n.id}
                  className={
                    n.is_read
                      ? "bg-card border border-border rounded-2xl p-4"
                      : "bg-secondary border border-brand-pink/30 rounded-2xl p-4"
                  }
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconTone(n.type)}`}
                    >
                      {iconFor(n.type)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-sm">{copy.title}</p>
                        <span className="text-xs text-muted-foreground">
                          {relativeDate(n.created_at, lang)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{copy.body}</p>
                      <NotificationListingLink metadata={n.metadata} />
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {!n.is_read && (
                          <button
                            type="button"
                            disabled={busyId === n.id}
                            onClick={() => void markOneRead(n.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold hover:bg-muted disabled:opacity-60"
                          >
                            <Check size={13} /> {t("notificationMarkRead")}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === n.id}
                          onClick={() => void deleteOne(n.id)}
                          aria-label={t("notificationDelete")}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-status-error hover:bg-muted disabled:opacity-60"
                        >
                          <Trash2 size={13} /> {t("notificationDelete")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

interface NotificationText {
  title: string;
  body: string;
}

function notificationText(
  notification: NotificationRow,
  t: ReturnType<typeof useI18n>["t"],
): NotificationText {
  if (notification.type === "FOLLOW") {
    const parsed = z
      .object({ follower_name: z.string().min(1).optional() })
      .safeParse(notification.metadata);
    const name = parsed.success ? parsed.data.follower_name : undefined;
    return {
      title: t("newFollowerTitle"),
      body: name === undefined ? t("newFollowerBodyUnknown") : t("newFollowerBody", { name }),
    };
  }
  return { title: notification.title, body: notification.body };
}

function NotificationListingLink({ metadata }: { metadata: Json }): React.JSX.Element | null {
  const { t } = useI18n();
  const parsed = z.object({ ad_id: z.uuid() }).safeParse(metadata);
  if (!parsed.success) {
    return null;
  }
  return (
    <Link
      to="/ads/$id"
      params={{ id: parsed.data.ad_id }}
      className="text-sm text-brand-pink mt-2 inline-block hover:underline"
    >
      {t("viewListing")}
    </Link>
  );
}
