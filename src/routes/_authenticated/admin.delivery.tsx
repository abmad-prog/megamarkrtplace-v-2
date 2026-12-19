import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Pencil, Plus, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import type { DeliveryCompanyRow } from "@/lib/marketplace";
import { adminListSellerDelivery } from "@/lib/delivery.functions";
import { useI18n } from "@/lib/i18n";

const deliveryAdminOptions = queryOptions({
  queryKey: ["delivery-companies", "admin"],
  queryFn: async (): Promise<Array<DeliveryCompanyRow>> => {
    const { data, error } = await supabase
      .from("delivery_companies")
      .select("*")
      .order("sort_order");
    if (error !== null) {
      throw new Error(error.message);
    }
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/admin/delivery")({
  head: () => ({
    meta: [
      { title: "Delivery Companies — MEGA Super Admin" },
      {
        name: "description",
        content: "Manage delivery companies, fees and announcements on MEGA Marketplace.",
      },
    ],
  }),
  loader: ({ context }) =>
    context.queryClient.query({ ...deliveryAdminOptions, staleTime: "static" }),
  component: DeliveryAdminPage,
});

type Draft = {
  id: string | null;
  name: string;
  name_fr: string;
  name_ar: string;
  base_fee_dzd: string;
  estimated_days: string;
  commission_notes: string;
  phone: string;
  website: string;
  supports_cod: boolean;
  supports_stop_desk: boolean;
  supports_home_delivery: boolean;
  is_active: boolean;
  announce: boolean;
};

const emptyDraft: Draft = {
  id: null,
  name: "",
  name_fr: "",
  name_ar: "",
  base_fee_dzd: "0",
  estimated_days: "1-3",
  commission_notes: "",
  phone: "",
  website: "",
  supports_cod: true,
  supports_stop_desk: true,
  supports_home_delivery: true,
  is_active: true,
  announce: true,
};

function toDraft(c: DeliveryCompanyRow): Draft {
  return {
    id: c.id,
    name: c.name,
    name_fr: c.name_fr,
    name_ar: c.name_ar,
    base_fee_dzd: String(c.base_fee_dzd),
    estimated_days: c.estimated_days,
    commission_notes: c.commission_notes ?? "",
    phone: c.phone ?? "",
    website: c.website ?? "",
    supports_cod: c.supports_cod,
    supports_stop_desk: c.supports_stop_desk,
    supports_home_delivery: c.supports_home_delivery,
    is_active: c.is_active,
    announce: true,
  };
}

function slugify(value: string): string {
  const s = value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-|-$/gu, "");
  return s === "" ? `company-${Date.now()}` : s;
}

type DeliveryCompanyWrite = {
  name: string;
  name_fr: string;
  name_ar: string;
  base_fee_dzd: number;
  estimated_days: string;
  commission_notes: string | null;
  phone: string | null;
  website: string | null;
  supports_cod: boolean;
  supports_stop_desk: boolean;
  supports_home_delivery: boolean;
  is_active: boolean;
};

type SupabaseError = { code: string; message: string };

function isMissingFunction(error: SupabaseError): boolean {
  return error.code === "PGRST202" || error.message.includes("Could not find the function");
}

function isMissingCommissionColumn(error: SupabaseError): boolean {
  return (
    (error.code === "PGRST204" || error.message.includes("schema cache")) &&
    error.message.includes("commission_notes")
  );
}

function withoutCommissionNotes(
  row: DeliveryCompanyWrite,
): Omit<DeliveryCompanyWrite, "commission_notes"> {
  return {
    name: row.name,
    name_fr: row.name_fr,
    name_ar: row.name_ar,
    base_fee_dzd: row.base_fee_dzd,
    estimated_days: row.estimated_days,
    phone: row.phone,
    website: row.website,
    supports_cod: row.supports_cod,
    supports_stop_desk: row.supports_stop_desk,
    supports_home_delivery: row.supports_home_delivery,
    is_active: row.is_active,
  };
}

async function announce(title: string, body: string, companyId: string | null): Promise<void> {
  const metadata = { kind: "delivery", company_id: companyId };
  const { error } = await supabase.rpc("broadcast_platform_announcement", {
    _title: title,
    _body: body,
    _metadata: metadata,
  });
  if (error === null) {
    return;
  }
  if (!isMissingFunction(error)) {
    throw new Error(error.message);
  }
  // Fallback for databases where the broadcast RPC migration is not applied yet.
  const { data: recipients, error: recipientsError } = await supabase
    .from("profiles")
    .select("id")
    .eq("status", "ACTIVE");
  if (recipientsError !== null) {
    throw new Error(recipientsError.message);
  }
  if (recipients.length === 0) {
    return;
  }
  const { error: insertError } = await supabase.from("notifications").insert(
    recipients.map((recipient) => ({
      user_id: recipient.id,
      type: "ADMIN_ANNOUNCEMENT" as const,
      title,
      body,
      metadata,
    })),
  );
  if (insertError !== null) {
    throw new Error(insertError.message);
  }
}

function DeliveryAdminPage(): React.JSX.Element {
  const { isSuperAdmin } = useAuth();
  const { data: companies } = useSuspenseQuery(deliveryAdminOptions);
  const { t } = useI18n();
  const { data: sellerAccounts = [] } = useQuery({
    queryKey: ["admin-seller-delivery"],
    queryFn: () => adminListSellerDelivery(),
  });
  const companyNames = new Map(companies.map((c) => [c.slug, c.name]));
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);

  const refresh = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ["delivery-companies"] });
  };

  const save = useMutation({
    mutationFn: async (d: Draft): Promise<void> => {
      const fee = Number(d.base_fee_dzd);
      if (
        d.name.trim() === "" ||
        d.name_fr.trim() === "" ||
        d.name_ar.trim() === "" ||
        !Number.isFinite(fee) ||
        fee < 0
      ) {
        throw new Error("Names (EN/FR/AR) and a valid fee are required / الأسماء والسعر مطلوبة");
      }
      const row: DeliveryCompanyWrite = {
        name: d.name.trim(),
        name_fr: d.name_fr.trim(),
        name_ar: d.name_ar.trim(),
        base_fee_dzd: fee,
        estimated_days: d.estimated_days.trim(),
        commission_notes: d.commission_notes.trim() === "" ? null : d.commission_notes.trim(),
        phone: d.phone.trim() === "" ? null : d.phone.trim(),
        website: d.website.trim() === "" ? null : d.website.trim(),
        supports_cod: d.supports_cod,
        supports_stop_desk: d.supports_stop_desk,
        supports_home_delivery: d.supports_home_delivery,
        is_active: d.is_active,
      };
      const previous = d.id === null ? undefined : companies.find((c) => c.id === d.id);
      let id = d.id;
      if (id === null) {
        let result = await supabase
          .from("delivery_companies")
          .insert({ ...row, slug: slugify(d.name), sort_order: companies.length + 1 })
          .select("id")
          .single();
        if (result.error !== null && isMissingCommissionColumn(result.error)) {
          result = await supabase
            .from("delivery_companies")
            .insert({
              ...withoutCommissionNotes(row),
              slug: slugify(d.name),
              sort_order: companies.length + 1,
            })
            .select("id")
            .single();
        }
        if (result.error !== null) {
          throw new Error(result.error.message);
        }
        if (result.data === null) {
          throw new Error("Delivery company was not created");
        }
        id = result.data.id;
      } else {
        const updatedAt = new Date().toISOString();
        let result = await supabase
          .from("delivery_companies")
          .update({ ...row, updated_at: updatedAt })
          .eq("id", id);
        if (result.error !== null && isMissingCommissionColumn(result.error)) {
          result = await supabase
            .from("delivery_companies")
            .update({ ...withoutCommissionNotes(row), updated_at: updatedAt })
            .eq("id", id);
        }
        if (result.error !== null) {
          throw new Error(result.error.message);
        }
      }
      if (d.announce) {
        if (previous === undefined) {
          await announce(
            `شركة توصيل جديدة: ${row.name_ar}`,
            `New delivery company / Nouvelle société: ${row.name} — ${fee} DA, ${row.estimated_days} days.`,
            id,
          );
        } else if (previous.is_active && !row.is_active) {
          await announce(
            `إيقاف شركة التوصيل: ${row.name_ar}`,
            `${row.name} is no longer available / n'est plus disponible.`,
            id,
          );
        } else {
          const changes: Array<string> = [];
          if (previous.base_fee_dzd !== fee) {
            changes.push(`Fee: ${previous.base_fee_dzd} → ${fee} DA`);
          }
          if ((previous.commission_notes ?? "") !== (row.commission_notes ?? "")) {
            changes.push(`Commission: ${row.commission_notes ?? "-"}`);
          }
          if (previous.estimated_days !== row.estimated_days) {
            changes.push(`Delay: ${row.estimated_days} days`);
          }
          if (!previous.is_active && row.is_active) {
            changes.push("Available again / متاحة مجددا");
          }
          await announce(
            `تحديث في خدمة التوصيل: ${row.name_ar}`,
            `${row.name} — ${changes.length > 0 ? changes.join(" · ") : "Updated details / تحديث المعلومات"}`,
            id,
          );
        }
      }
    },
    onSuccess: async () => {
      toast.success("Saved / تم الحفظ");
      setDraft(null);
      await refresh();
    },
    onError: (e: Error) => {
      toast.error(e.message);
    },
  });

  const remove = useMutation({
    mutationFn: async (c: DeliveryCompanyRow): Promise<void> => {
      const { error } = await supabase.from("delivery_companies").delete().eq("id", c.id);
      if (error !== null) {
        throw new Error(error.message);
      }
      await announce(
        `إزالة شركة التوصيل: ${c.name_ar}`,
        `${c.name} has been removed from MEGA / a été retirée.`,
        c.id,
      );
    },
    onSuccess: async () => {
      toast.success("Removed / تمت الإزالة");
      await refresh();
    },
    onError: (e: Error) => {
      toast.error(e.message);
    },
  });

  if (!isSuperAdmin) {
    return (
      <AdminShell>
        <p className="text-muted-foreground">Super Admin access required.</p>
      </AdminShell>
    );
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]): void => {
    setDraft((d) => (d === null ? d : { ...d, [key]: value }));
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Truck className="text-brand-pink" /> Delivery Companies / شركات التوصيل
        </h1>
        <button
          type="button"
          onClick={() => {
            setDraft(emptyDraft);
          }}
          className="px-4 py-2 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold flex items-center gap-2"
        >
          <Plus size={16} /> Add company / إضافة شركة
        </button>
      </div>

      <div className="grid gap-3">
        {companies.map((c) => (
          <article
            key={c.id}
            className="bg-card border border-border rounded-2xl p-4 grid grid-cols-[minmax(0,1fr)_auto] gap-3"
          >
            <div className="min-w-0 space-y-1">
              <h2 className="font-semibold truncate">
                {c.name} · {c.name_fr} · <span dir="rtl">{c.name_ar}</span>
              </h2>
              <p className="text-sm text-muted-foreground">
                {c.base_fee_dzd} DA · {c.estimated_days} days
                {(c.commission_notes ?? "") === "" ? "" : ` · ${c.commission_notes ?? ""}`}
              </p>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <span
                  className={
                    c.is_active
                      ? "px-2 py-0.5 rounded-full bg-brand-pink/10 text-brand-pink"
                      : "px-2 py-0.5 rounded-full bg-muted text-muted-foreground"
                  }
                >
                  {c.is_active ? "Active" : "Inactive"}
                </span>
                {c.supports_cod && <span className="px-2 py-0.5 rounded-full bg-muted">COD</span>}
                {c.supports_stop_desk && (
                  <span className="px-2 py-0.5 rounded-full bg-muted">Stop Desk</span>
                )}
                {c.supports_home_delivery && (
                  <span className="px-2 py-0.5 rounded-full bg-muted">Home</span>
                )}
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                type="button"
                aria-label={`Edit ${c.name}`}
                onClick={() => {
                  setDraft(toDraft(c));
                }}
                className="p-2 rounded-lg hover:bg-muted"
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                aria-label={`Remove ${c.name}`}
                onClick={() => {
                  if (window.confirm(`Remove ${c.name}?`)) {
                    remove.mutate(c);
                  }
                }}
                className="p-2 rounded-lg hover:bg-muted text-status-error"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))}
        {companies.length === 0 && (
          <p className="text-muted-foreground">No delivery companies yet.</p>
        )}
      </div>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-bold">{t("adminDeliverySellersTitle")}</h2>
        {sellerAccounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("adminDeliverySellersEmpty")}</p>
        ) : (
          <div className="grid gap-3">
            {sellerAccounts.map((account) => (
              <article
                key={`${account.seller_id}-${account.company_slug}`}
                className="bg-card border border-border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold truncate">
                    {account.seller_name === ""
                      ? account.seller_id.slice(0, 8)
                      : account.seller_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {companyNames.get(account.company_slug) ?? account.company_slug}
                    {account.last_error !== null && account.last_error !== ""
                      ? ` · ${t("deliveryLastError")}: ${account.last_error}`
                      : ""}
                  </p>
                </div>
                <span
                  className={
                    account.verified_at !== null && account.is_active
                      ? "px-2.5 py-1 rounded-full bg-status-success/10 text-status-success text-[11px] font-semibold"
                      : "px-2.5 py-1 rounded-full bg-muted text-muted-foreground text-[11px] font-semibold"
                  }
                >
                  {account.verified_at !== null && account.is_active
                    ? t("adminDeliveryEnabled")
                    : t("adminDeliveryDisabled")}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>

      {draft !== null && (
        <div
          className="fixed inset-0 z-50 bg-dark-surface/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            className="bg-card w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(draft);
            }}
          >
            <h2 className="text-lg font-bold">
              {draft.id === null ? "Add company / إضافة شركة" : "Edit company / تعديل الشركة"}
            </h2>
            {(
              [
                ["name", "Name (EN)"],
                ["name_fr", "Nom (FR)"],
                ["name_ar", "الاسم (AR)"],
                ["base_fee_dzd", "Base fee (DA) / السعر"],
                ["estimated_days", "Estimated days / مدة التوصيل"],
                ["commission_notes", "Commission & notes / العمولة والملاحظات"],
                ["phone", "Phone"],
                ["website", "Website"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block text-sm">
                <span className="font-medium">{label}</span>
                <input
                  dir={key === "name_ar" ? "rtl" : undefined}
                  type={key === "base_fee_dzd" ? "number" : "text"}
                  value={draft[key]}
                  onChange={(e) => {
                    set(key, e.target.value);
                  }}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2"
                />
              </label>
            ))}
            {(
              [
                ["supports_cod", "Cash on delivery / الدفع عند الاستلام"],
                ["supports_stop_desk", "Stop desk / مكتب"],
                ["supports_home_delivery", "Home delivery / للمنزل"],
                ["is_active", "Active / نشطة"],
                ["announce", "Send announcement to all users / إرسال إشعار للمستخدمين"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft[key]}
                  onChange={(e) => {
                    set(key, e.target.checked);
                  }}
                  className="accent-brand-pink"
                />
                {label}
              </label>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                }}
                className="px-4 py-2 rounded-xl border border-border text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={save.isPending}
                className="px-4 py-2 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold"
              >
                {save.isPending ? "..." : "Save / حفظ"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
