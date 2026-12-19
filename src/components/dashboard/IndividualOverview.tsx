import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Eye, ListChecks, MessageCircle, Plus } from "lucide-react";
import { StatCard } from "@/components/BusinessStatCard";
import { supabase } from "@/integrations/supabase/client";
import { formatDzd } from "@/lib/algeria-locations";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { MyAdRow } from "@/components/dashboard/MyAdCard";

/**
 * The dashboard of an individual seller.
 * @returns The dashboard element.
 */
export function IndividualOverview(): React.JSX.Element {
  const { userId, profile } = useAuth();
  const { lang, t } = useI18n();

  const { data: myAds = [] } = useQuery<Array<MyAdRow>>({
    queryKey: ["my-ads", userId],
    queryFn: async () => {
      if (userId === null) {
        return [];
      }
      const { data, error } = await supabase
        .from("ads")
        .select("id, title, price, status, views, wilaya, images")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? [];
    },
    enabled: userId !== null,
  });

  const { data: unreadMessages = 0 } = useQuery<number>({
    queryKey: ["unread-messages", userId],
    queryFn: async () => {
      if (userId === null) {
        return 0;
      }
      const { count } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", userId)
        .eq("is_read", false);
      return count ?? 0;
    },
    enabled: userId !== null,
  });

  const activeAds = myAds.filter((a) => a.status === "ACTIVE").length;
  const soldAds = myAds.filter((a) => a.status === "SOLD").length;
  const totalViews = myAds.reduce((sum, a) => sum + a.views, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            {t("welcomeBack", { name: profile?.name?.split(" ")[0] ?? t("sellerInfo") })}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("dashboardSubtitle")}</p>
        </div>
        <Link
          to="/dashboard/create"
          className="inline-flex items-center gap-2 bg-brand-gradient text-primary-foreground px-5 py-3 rounded-xl text-sm font-semibold shadow-card hover:opacity-95"
        >
          <Plus size={18} /> {t("postNewAd")}
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={t("activeAds")} value={activeAds} icon={ListChecks} />
        <StatCard label={t("soldItems")} value={soldAds} icon={CheckCircle2} />
        <StatCard label={t("totalViews")} value={totalViews} icon={Eye} />
        <StatCard label={t("unreadMessagesLabel")} value={unreadMessages} icon={MessageCircle} />
      </div>

      <div className="bg-card border border-border rounded-3xl p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{t("recentListings")}</h2>
          <Link to="/dashboard/ads" className="text-xs font-semibold text-brand-pink hover:underline">
            {t("manageAll")}
          </Link>
        </div>
        {myAds.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">{t("noAdsYet")}</p>
        ) : (
          <div className="divide-y divide-border">
            {myAds.slice(0, 5).map((ad) => (
              <div key={ad.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <Link
                    to="/ads/$id"
                    params={{ id: ad.id }}
                    className="font-semibold text-sm hover:text-brand-pink truncate block"
                  >
                    {ad.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatDzd(ad.price, lang)} · {ad.wilaya} · {ad.views} {t("views")}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-muted text-xs font-semibold shrink-0">
                  {ad.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
