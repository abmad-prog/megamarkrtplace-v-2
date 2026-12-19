import { useEffect } from "react";
import { z } from "zod";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

const notificationRowSchema = z.object({ title: z.string().nullable().optional() });

/**
 * Browser title count plus a toast when a message or a notification arrives.
 * @returns Nothing.
 */
export function RealtimeAlerts(): null {
  const { userId, unreadMessages, unreadNotifications } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  useEffect(() => {
    const base = "MEGA Marketplace";
    const total = unreadMessages + unreadNotifications;
    document.title = total > 0 ? `(${total}) ${base}` : base;
  }, [unreadMessages, unreadNotifications]);

  useEffect(() => {
    if (userId === null) {
      return () => {
        // no-op
      };
    }
    const channel = supabase
      .channel(`alerts-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`,
        },
        () => {
          toast.message(t("newMessageToast"), {
            action: {
              label: t("viewMessage"),
              onClick: () => {
                void navigate({ to: "/messages" });
              },
            },
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const parsedRow = notificationRowSchema.safeParse(payload.new);
          const title = parsedRow.success ? parsedRow.data.title : undefined;
          if (title !== undefined && title !== null && title !== "") {
            toast.message(title);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [navigate, t, userId]);

  return null;
}
