import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { fetchPublicSellerProfiles } from "@/lib/marketplace";

// Settings section listing the people the user blocked, with unblock confirmation.
export function BlockedUsersSection(): React.JSX.Element {
  const { t } = useI18n();
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const { data: blockedUsers = [], isLoading } = useQuery({
    queryKey: ["blocked-users", userId],
    queryFn: async () => {
      if (userId === null) {
        return [];
      }
      const { data, error } = await supabase
        .from("user_blocks")
        .select("blocked_id")
        .eq("blocker_id", userId);
      if (error !== null) {
        throw new Error(error.message);
      }
      const ids = (data ?? []).map((row) => row.blocked_id);
      const profiles = await fetchPublicSellerProfiles(ids);
      return ids.map((id) => ({ id, profile: profiles.get(id) ?? null }));
    },
    enabled: userId !== null,
  });

  async function unblock(blockedId: string): Promise<void> {
    if (userId === null) {
      return;
    }
    setPendingId(blockedId);
    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", userId)
      .eq("blocked_id", blockedId);
    setPendingId(null);
    if (error !== null) {
      toast.error(t("unblockFailed"));
      return;
    }
    setConfirmTarget(null);
    await queryClient.invalidateQueries({ queryKey: ["blocked-users"] });
    await queryClient.invalidateQueries({ queryKey: ["blocks"] });
    await queryClient.invalidateQueries({ queryKey: ["messages"] });
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
    toast.success(t("userUnblocked"));
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          {t("settingsSectionBlocked")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t("blockedUsersHint")}</p>
      </div>

      <section className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <Ban size={18} className="text-muted-foreground" />
          <h2 className="text-lg font-bold">{t("blockedUsers")}</h2>
        </div>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : blockedUsers.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noBlockedUsers")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {blockedUsers.map(({ id, profile }) => {
              const name = profile?.name ?? id.slice(0, 8);
              return (
                <li key={id} className="flex items-center gap-3 py-3">
                  <div className="w-10 h-10 rounded-full bg-brand-gradient text-primary-foreground font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                    {profile?.avatar !== null && profile?.avatar !== undefined ? (
                      <img
                        loading="lazy"
                        decoding="async"
                        src={profile.avatar}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/sellers/$id"
                      params={{ id }}
                      className="text-sm font-bold truncate block hover:underline"
                    >
                      {name}
                    </Link>
                    {profile?.wilaya !== null && profile?.wilaya !== undefined && (
                      <p className="text-xs text-muted-foreground truncate">{profile.wilaya}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={pendingId === id}
                    onClick={() => {
                      setConfirmTarget({ id, name });
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-semibold disabled:opacity-60"
                  >
                    {t("unblockUser")}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(value) => {
          if (!value) {
            setConfirmTarget(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("unblockConfirmTitle")}</DialogTitle>
            <DialogDescription>
              {confirmTarget === null ? "" : t("unblockConfirmBody", { name: confirmTarget.name })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                setConfirmTarget(null);
              }}
              className="px-4 h-10 rounded-xl border border-border text-sm font-semibold hover:bg-muted"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={pendingId !== null}
              onClick={() => {
                if (confirmTarget === null) {
                  return;
                }
                void unblock(confirmTarget.id);
              }}
              className="px-4 h-10 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
            >
              {pendingId === null ? t("unblockUser") : t("updating")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
