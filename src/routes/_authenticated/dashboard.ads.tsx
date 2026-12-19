import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/DashboardShell";
import { MyAdCard } from '@/components/dashboard/MyAdCard';
import type { MyAdRow } from '@/components/dashboard/MyAdCard';
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { AdStatus } from "@/lib/marketplace";

const MY_ADS_PAGE_SIZE = 200;

function myAdsOptions(userId: string) {
  return queryOptions({
    queryKey: ["my-ads", userId],
    queryFn: async (): Promise<Array<MyAdRow>> => {
      const { data, error } = await supabase
        .from("ads")
        .select("id, title, price, status, views, wilaya, images, is_featured")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(MY_ADS_PAGE_SIZE);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? [];
    },
    enabled: userId !== "",
  });
}

export const Route = createFileRoute("/_authenticated/dashboard/ads")({
  head: () => ({
    meta: [
      { title: "My Listings — MEGA Marketplace" },
      {
        name: "description",
        content: "Edit, mark as sold, or remove your MEGA Marketplace listings.",
      },
      { property: "og:title", content: "My Listings — MEGA Marketplace" },
      { property: "og:description", content: "Manage your listings on MEGA Marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      return;
    }
    await context.queryClient.query({ ...myAdsOptions(data.user.id), staleTime: "static" });
  },
  component: MyAdsPage,
});

function MyAdsPage(): React.JSX.Element {
  const { userId, isBanned } = useAuth();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"ALL" | AdStatus>("ALL");

  const { data: ads = [], isLoading } = useQuery(myAdsOptions(userId ?? ""));

  const filtered = tab === "ALL" ? ads : ads.filter((a) => a.status === tab);

  function statusLabel(status: "ALL" | AdStatus): string {
    if (status === "ALL") {
      return t("statusAll");
    }
    if (status === "ACTIVE") {
      return t("statusActive");
    }
    if (status === "SOLD") {
      return t("statusSold");
    }
    return t("statusDeactivated");
  }

  async function updateStatus(adId: string, status: AdStatus): Promise<void> {
    if (isBanned) {
      toast.error(t("errRestrictedModify"));
      return;
    }
    const { error } = await supabase.from("ads").update({ status }).eq("id", adId);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("listingMarkedAs", { status }));
    await queryClient.invalidateQueries({ queryKey: ["my-ads"] });
  }

  async function toggleFeatured(adId: string, featured: boolean): Promise<void> {
    if (isBanned) {
      toast.error(t("errRestrictedModify"));
      return;
    }
    const { error } = await supabase.from("ads").update({ is_featured: featured }).eq("id", adId);
    if (error !== null) {
      toast.error(t("promoteError"));
      return;
    }
    toast.success(featured ? t("promoted") : t("promote"));
    await queryClient.invalidateQueries({ queryKey: ["my-ads"] });
  }

  async function deleteAd(adId: string): Promise<void> {
    if (isBanned) {
      toast.error(t("errRestrictedDelete"));
      return;
    }
    const { error } = await supabase.from("ads").delete().eq("id", adId);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("listingDeleted"));
    await queryClient.invalidateQueries({ queryKey: ["my-ads"] });
  }

  if (isBanned) {
    return (
      <DashboardShell>
        <div className="bg-card border border-status-error/30 rounded-3xl p-8 text-center space-y-2 shadow-card">
          <h1 className="text-xl font-extrabold text-status-error">{t("accountRestricted")}</h1>
          <p className="text-sm text-muted-foreground">{t("accountSuspended")}</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{t("myAds")}</h1>
            <p className="text-sm text-muted-foreground mt-2">
              {t("myAdsCount", { count: ads.length })}
            </p>
          </div>
          <Link
            to="/dashboard/create"
            className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-brand-pink text-primary-foreground text-sm font-semibold shadow-card hover:bg-brand-pink/90"
          >
            <Plus size={17} /> {t("postNewAd")}
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "ACTIVE", "SOLD", "DEACTIVATED"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setTab(status);
              }}
              className={
                tab === status
                  ? "px-4 py-2 rounded-full bg-brand-pink text-primary-foreground text-xs font-semibold shadow-card"
                  : "px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-muted-foreground hover:text-foreground"
              }
            >
              {statusLabel(status)}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-card border border-border rounded-3xl p-10 text-center">
            <p className="font-bold">{t("noListingsInView")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((ad) => (
              <MyAdCard
                key={ad.id}
                ad={ad}
                statusLabel={statusLabel}
                onToggleStatus={(adId, status) => {
                  void updateStatus(adId, status);
                }}
                onDelete={(adId) => {
                  void deleteAd(adId);
                }}
                onToggleFeatured={(adId, featured) => {
                  void toggleFeatured(adId, featured);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
