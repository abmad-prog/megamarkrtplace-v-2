import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AdForm } from "@/components/AdForm";
import type { AdFormValues } from "@/components/AdForm";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useMyAccount } from "@/lib/account-type";

export const Route = createFileRoute("/_authenticated/dashboard/create")({
  head: () => ({
    meta: [
      { title: "Post a New Ad — MEGA Marketplace Algeria" },
      {
        name: "description",
        content: "Publish a free listing in DZD across Algeria's 69 Wilayas.",
      },
      { property: "og:title", content: "Post a New Ad — MEGA Marketplace" },
      { property: "og:description", content: "Publish your listing on MEGA Marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreateAdPage,
});

function CreateAdPage(): React.JSX.Element {
  const { userId, profile } = useAuth();
  const { accountId } = useMyAccount();
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleCreate(values: AdFormValues): Promise<void> {
    if (userId === null) {
      toast.error(t("pleaseLoginFirst"));
      return;
    }
    const { data, error } = await supabase
      .from("ads")
      .insert({
        ...values,
        user_id: userId,
        account_id: accountId,
        status: "ACTIVE",
      })
      .select("id")
      .single();

    if (error !== null || data === null) {
      toast.error(error?.message ?? t("couldNotPublish"));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["ads"] });
    await queryClient.invalidateQueries({ queryKey: ["my-ads"] });
    await queryClient.invalidateQueries({ queryKey: ["agency-listings"] });
    await queryClient.invalidateQueries({ queryKey: ["business-listings"] });
    await queryClient.invalidateQueries({ queryKey: ["categories"] });
    toast.success(t("listingPublished"));
    void navigate({ to: "/ads/$id", params: { id: data.id } });
  }

  return (
    <DashboardShell>
      <div className="space-y-8">
        <nav aria-label={t("myAds")} className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link to="/dashboard/ads" className="hover:text-brand-pink">
            {t("myAds")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-semibold text-foreground">{t("postNewAdTitle")}</span>
        </nav>
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            {t("postNewAdTitle")}
          </h1>
          <p className="text-sm text-muted-foreground mt-2">{t("postNewAdSub")}</p>
        </div>
        {profile !== null && !profile.email_verified && !profile.phone_verified ? (
          <div className="max-w-xl rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-card space-y-4">
            <span className="inline-flex w-12 h-12 items-center justify-center rounded-full bg-brand-pink/10 text-brand-pink">
              <ShieldCheck size={22} />
            </span>
            <h2 className="text-lg font-bold">{t("publishNeedsVerificationTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("publishNeedsVerificationBody")}</p>
            <Link
              to="/settings"
              className="inline-flex h-11 items-center rounded-xl bg-brand-gradient px-6 text-sm font-semibold text-primary-foreground"
            >
              {t("goToVerification")}
            </Link>
          </div>
        ) : (
          <AdForm submitLabel={t("publishListing")} onSubmit={handleCreate} />
        )}
      </div>
    </DashboardShell>
  );
}
