import { useState } from "react";
import { z } from "zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { formatJoinDate } from "@/lib/dates";
import { signedVerificationUrl } from "@/lib/tax-profile";

interface PendingAd {
  id: string;
  title: string;
  price: number;
  wilaya: string;
  created_at: string;
}

interface PendingDoc {
  id: string;
  account_id: string;
  created_at: string;
  accounts: { display_name: string; account_type: string } | null;
}

interface QueueData {
  ads: Array<PendingAd>;
  docs: Array<PendingDoc>;
}

const pendingDocAccountSchema = z.object({
  display_name: z.string(),
  account_type: z.string(),
});

const pendingDocSchema = z.object({
  id: z.string(),
  account_id: z.string(),
  created_at: z.string(),
  accounts: z
    .union([pendingDocAccountSchema, z.array(pendingDocAccountSchema)])
    .nullable()
    .transform((value) => (Array.isArray(value) ? (value[0] ?? null) : value)),
});

const queueOptions = queryOptions({
  queryKey: ["admin-queue"],
  queryFn: async (): Promise<QueueData> => {
    const [adsRes, docsRes] = await Promise.all([
      supabase
        .from("ads")
        .select("id, title, price, wilaya, created_at")
        .eq("status", "PENDING")
        .order("created_at", { ascending: true })
        .limit(100),
      supabase
        .from("account_verification_documents")
        .select("id, account_id, created_at, accounts(display_name, account_type)")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(100),
    ]);
    if (adsRes.error !== null) {throw new Error(adsRes.error.message);}
    if (docsRes.error !== null) {throw new Error(docsRes.error.message);}
    const parsedDocs = z.array(pendingDocSchema).safeParse(docsRes.data ?? []);
    if (!parsedDocs.success) {
      throw new Error("Invalid pending documents response");
    }
    return {
      ads: adsRes.data ?? [],
      docs: parsedDocs.data,
    };
  },
});

export const Route = createFileRoute("/_authenticated/admin/queue")({
  head: () => ({
    meta: [{ title: "Review queue — MEGA Admin" }],
  }),
  loader: ({ context }) => context.queryClient.query({ ...queueOptions, staleTime: "static" }),
  component: AdminQueuePage,
});

function AdminQueuePage(): React.JSX.Element {
  const { userId } = useAuth();
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();
  const { data: queue, isLoading } = useQuery(queueOptions);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function setAdStatus(adId: string, status: "ACTIVE" | "DEACTIVATED"): Promise<void> {
    setBusyId(adId);
    const { error } = await supabase.from("ads").update({ status }).eq("id", adId);
    setBusyId(null);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["admin-queue"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-ads"] });
  }

  async function reviewDoc(docId: string, accountId: string, approve: boolean): Promise<void> {
    if (userId === null) {return;}
    setBusyId(docId);
    try {
      const { error } = await supabase
        .from("account_verification_documents")
        .update({
          status: approve ? "approved" : "rejected",
          reviewed_by: userId,
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", docId);
      if (error !== null) {throw new Error(error.message);}
      const { error: accountError } = await supabase
        .from("accounts")
        .update({ is_verified: approve, updated_at: new Date().toISOString() })
        .eq("id", accountId);
      if (accountError !== null) {throw new Error(accountError.message);}
      toast.success(approve ? t("adminApproveSuccess") : t("adminRejectSuccess"));
      await queryClient.invalidateQueries({ queryKey: ["admin-queue"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-verifications"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("invoiceError"));
    } finally {
      setBusyId(null);
    }
  }

  async function openDocument(doc: PendingDoc): Promise<void> {
    const { data } = await supabase
      .from("account_verification_documents")
      .select("file_url")
      .eq("id", doc.id)
      .maybeSingle();
    const url = data === null ? null : await signedVerificationUrl(data.file_url);
    if (url === null) {
      toast.error(t("taxFileUnavailable"));
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const ads = queue?.ads ?? [];
  const docs = queue?.docs ?? [];

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{t("queue")}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t("queueSubtitle")}</p>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-brand-pink">
            {ads.length + docs.length}
          </span>
        </div>

        {isLoading ? (
          <div className="h-40 rounded-3xl bg-muted animate-pulse" />
        ) : (
          <>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">
                {t("pendingListings")} ({ads.length})
              </h2>
              {ads.length === 0 ? (
                <p className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground shadow-card">
                  {t("noPendingListings")}
                </p>
              ) : (
                ads.map((ad) => (
                  <div
                    key={ad.id}
                    className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-wrap items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <Link
                        to="/ads/$id"
                        params={{ id: ad.id }}
                        className="font-bold text-sm hover:text-brand-pink truncate block"
                      >
                        {ad.title}
                      </Link>
                      <p className="text-xs text-muted-foreground mt-1">
                        {ad.wilaya} · {formatJoinDate(ad.created_at, lang)}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="bg-status-success text-white"
                        disabled={busyId === ad.id}
                        onClick={() => void setAdStatus(ad.id, "ACTIVE")}
                      >
                        {busyId === ad.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        {t("adminApprove")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-status-error"
                        disabled={busyId === ad.id}
                        onClick={() => void setAdStatus(ad.id, "DEACTIVATED")}
                      >
                        <XCircle size={14} />
                        {t("adminReject")}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold">
                {t("pendingDocuments")} ({docs.length})
              </h2>
              {docs.length === 0 ? (
                <p className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground shadow-card">
                  {t("noPendingDocuments")}
                </p>
              ) : (
                docs.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-wrap items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm truncate">
                        {doc.accounts?.display_name ?? doc.account_id}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {doc.accounts?.account_type ?? "—"} · {formatJoinDate(doc.created_at, lang)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void openDocument(doc)}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-brand-pink hover:underline shrink-0"
                    >
                      <ExternalLink size={14} /> {t("adminOpenDocument")}
                    </button>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="bg-status-success text-white"
                        disabled={busyId === doc.id}
                        onClick={() => void reviewDoc(doc.id, doc.account_id, true)}
                      >
                        {busyId === doc.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        {t("adminApprove")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-status-error"
                        disabled={busyId === doc.id}
                        onClick={() => void reviewDoc(doc.id, doc.account_id, false)}
                      >
                        <XCircle size={14} />
                        {t("adminReject")}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </div>
    </AdminShell>
  );
}
