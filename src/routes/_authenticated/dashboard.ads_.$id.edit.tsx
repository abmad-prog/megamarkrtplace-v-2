import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdForm } from "@/components/AdForm";
import type { AdFormValues } from "@/components/AdForm";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

function editAdOptions(id: string) {
  return queryOptions({
    queryKey: ["edit-ad", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ads").select("*").eq("id", id).maybeSingle();
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? null;
    },
  });
}

export const Route = createFileRoute("/_authenticated/dashboard/ads_/$id/edit")({
  head: () => ({
    meta: [
      { title: "Edit Listing — MEGA Marketplace" },
      { name: "description", content: "Update your MEGA Marketplace listing details." },
      { property: "og:title", content: "Edit Listing — MEGA Marketplace" },
      { property: "og:description", content: "Edit your listing on MEGA Marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.query({ ...editAdOptions(params.id), staleTime: "static" }),
  component: EditAdPage,
});

function EditAdPage(): React.JSX.Element {
  const { id } = Route.useParams();
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: ad, isLoading } = useQuery(editAdOptions(id));

  async function handleUpdate(values: AdFormValues): Promise<void> {
    const { error } = await supabase
      .from("ads")
      .update({
        ...values,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["ads"] });
    await queryClient.invalidateQueries({ queryKey: ["my-ads"] });
    await queryClient.invalidateQueries({ queryKey: ["ad", id] });
    toast.success(t("listingUpdated"));
    void navigate({ to: "/ads/$id", params: { id } });
  }

  return (
    <DashboardShell>
      <div className="space-y-8">
        <nav aria-label={t("myAds")} className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link to="/dashboard/ads" className="hover:text-brand-pink">
            {t("myAds")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-semibold text-foreground">{t("editListing")}</span>
        </nav>
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            {t("editListing")}
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            {ad?.title ?? t("editListingSub")}
          </p>
        </div>
        {isLoading ? (
          <div className="h-96 rounded-3xl bg-muted animate-pulse" />
        ) : ad === null || ad === undefined ? (
          <div className="bg-card border border-border rounded-3xl p-8 text-center">
            {t("listingNotFound")}
          </div>
        ) : (
          <AdForm initial={ad} submitLabel={t("saveChanges")} onSubmit={handleUpdate} />
        )}
      </div>
    </DashboardShell>
  );
}
