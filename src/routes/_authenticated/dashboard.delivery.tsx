import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Handshake, KeyRound, Loader2, Truck } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/DashboardShell";
import { useI18n } from "@/lib/i18n";
import { getLocalizedDeliveryName } from "@/lib/marketplace";
import {
  getSellerDeliveryCompanies,
  saveSellerDeliveryCredentials,
  toggleSellerDeliveryAccount,
} from "@/lib/delivery.functions";
import type { SellerDeliveryCompanyView } from "@/lib/delivery/types";

export const Route = createFileRoute("/_authenticated/dashboard/delivery")({
  head: () => ({
    meta: [{ title: "Delivery companies — MEGA Marketplace" }],
  }),
  component: SellerDeliveryPage,
});

const inputClass =
  "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-pink";

function credentialLabel(field: string): string {
  switch (field) {
    case "apiId":
      return "API ID";
    case "apiToken":
      return "API Token";
    case "apiKey":
      return "API Key";
    case "tenantId":
      return "Tenant ID";
    case "token":
      return "Token";
    case "key":
      return "Key";
    case "guid":
      return "GUID";
    default:
      return field;
  }
}

function CompanyRow({ company }: { company: SellerDeliveryCompanyView }): React.JSX.Element {
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [showForm, setShowForm] = useState(false);

  const refresh = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["seller-delivery-companies"] }),
      queryClient.invalidateQueries({ queryKey: ["seller-delivery-options"] }),
      queryClient.invalidateQueries({ queryKey: ["ad-order-info"] }),
      queryClient.invalidateQueries({ queryKey: ["ads"] }),
    ]);
  };

  const save = useMutation({
    mutationFn: () =>
      saveSellerDeliveryCredentials({ data: { companySlug: company.slug, credentials: values } }),
    onSuccess: async (result) => {
      if (result.ok) {
        toast.success(t("deliverySaved"));
        setValues({});
        setShowForm(false);
        await refresh();
        return;
      }
      toast.error(result.error);
      await refresh();
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const toggle = useMutation({
    mutationFn: (next: boolean) =>
      toggleSellerDeliveryAccount({ data: { companySlug: company.slug, isActive: next } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(t("deliveryLastError"));
      }
      await refresh();
    },
  });

  const displayName = company.is_hand_to_hand
    ? t("orderHandToHand")
    : getLocalizedDeliveryName(company, lang);

  if (company.is_hand_to_hand) {
    return (
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="w-9 h-9 rounded-xl bg-secondary text-brand-pink flex items-center justify-center shrink-0">
          <Handshake size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold truncate">{displayName}</h2>
          <p className="text-xs text-muted-foreground truncate">
            {t("deliveryHandToHandHint")}
          </p>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-brand-pink">
          <CheckCircle2 size={13} /> {t("deliveryAlwaysAvailable")}
        </span>
      </div>
    );
  }

  return (
    <div className="px-4 py-3 space-y-2.5">
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-xl bg-secondary text-brand-pink flex items-center justify-center shrink-0">
          <Truck size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold truncate">{displayName}</h2>
          <p className="text-xs text-muted-foreground truncate">
            {company.estimated_days}
            {company.base_fee_dzd > 0 ? ` · ${company.base_fee_dzd} DZD` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {company.connected ? (
            <>
              <span
                className={
                  company.enabled
                    ? "hidden sm:inline-flex items-center rounded-full bg-status-success/10 px-2.5 py-1 text-xs font-semibold text-status-success"
                    : "hidden sm:inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground"
                }
              >
                {company.enabled ? t("deliveryShownInAds") : t("deliveryHiddenFromAds")}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={company.enabled}
                aria-label={company.enabled ? t("deliveryDisable") : t("deliveryEnable")}
                disabled={toggle.isPending}
                onClick={() => {
                  toggle.mutate(!company.enabled);
                }}
                className={
                  company.enabled
                    ? "min-w-16 px-3 py-1.5 rounded-full border border-border text-xs font-semibold hover:bg-muted inline-flex items-center justify-center"
                    : "min-w-16 px-3 py-1.5 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold inline-flex items-center justify-center"
                }
              >
                {toggle.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : company.enabled ? (
                  t("deliveryDisable")
                ) : (
                  t("deliveryEnable")
                )}
              </button>
              <button
                type="button"
                aria-label={t("deliveryUpdateKeys")}
                aria-expanded={showForm}
                onClick={() => {
                  setShowForm((open) => !open);
                }}
                className="p-2 rounded-lg border border-border hover:bg-muted"
              >
                <KeyRound size={15} />
              </button>
            </>
          ) : (
            <>
              <span className="hidden sm:inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {t("deliveryNotConnected")}
              </span>
              <button
                type="button"
                aria-expanded={showForm}
                onClick={() => {
                  setShowForm((open) => !open);
                }}
                className="px-3 py-1.5 rounded-full border border-border text-xs font-semibold hover:bg-muted inline-flex items-center gap-1.5"
              >
                <KeyRound size={14} />
                {showForm ? t("orderCancel") : t("deliveryConnect")}
              </button>
            </>
          )}
        </div>
      </div>

      {company.last_error !== null && company.last_error !== "" && (
        <p className="rounded-lg bg-status-error/10 px-3 py-2 text-xs text-status-error break-words">
          {t("deliveryLastError")}: {company.last_error}
        </p>
      )}

      {showForm && (
        <form
          className="space-y-3 rounded-lg bg-muted/40 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {company.required_credentials.map((field) => (
              <label key={field} className="block text-xs">
                <span className="font-medium">{credentialLabel(field)}</span>
                <input
                  type="password"
                  autoComplete="off"
                  required
                  value={values[field] ?? ""}
                  onChange={(e) => {
                    setValues((prev) => ({ ...prev, [field]: e.target.value }));
                  }}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setValues({});
              }}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold"
            >
              {t("orderCancel")}
            </button>
            <button
              type="submit"
              disabled={save.isPending}
              className="px-3.5 py-1.5 rounded-lg bg-brand-gradient text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {save.isPending && <Loader2 size={14} className="animate-spin" />}
              {save.isPending ? t("deliverySaving") : t("deliveryLinkSave")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function SellerDeliveryPage(): React.JSX.Element {
  const { t } = useI18n();
  const { data: companies = [], isLoading } = useQuery({
    queryKey: ["seller-delivery-companies"],
    queryFn: () => getSellerDeliveryCompanies(),
  });
  const available = companies.filter((company) => company.courier_supported);

  return (
    <DashboardShell wide>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("deliveryCompaniesTitle")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("deliveryCompaniesSubtitle")}</p>
        </div>
        {isLoading ? (
          <div className="rounded-2xl border border-border bg-card shadow-card divide-y divide-border overflow-hidden">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-16 bg-muted/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card shadow-card divide-y divide-border overflow-hidden">
            {available.map((company) => (
              <CompanyRow key={company.slug} company={company} />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
