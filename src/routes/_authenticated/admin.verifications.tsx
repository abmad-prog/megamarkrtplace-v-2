import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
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

const adminVerificationsOptions = queryOptions({
  queryKey: ["admin-verifications"],
  queryFn: async (): Promise<Array<QueueRow>> => {
    const { data, error } = await supabase
      .from("account_verification_documents")
      .select(
        "id, account_id, document_type, file_url, status, created_at, rc_number, nif_number, nis_number, article_number, rejection_reason, accounts(display_name, account_type, is_verified)",
      )
      .order("created_at", { ascending: true })
      .limit(200);
    if (error !== null) {throw new Error(error.message);}
    return data ?? [];
  },
});

export const Route = createFileRoute("/_authenticated/admin/verifications")({
  head: () => ({
    meta: [
      { title: "Verification requests — MEGA Admin" },
      { name: "description", content: "Review fiscal verification documents." },
    ],
  }),
  loader: ({ context }) => context.queryClient.query({ ...adminVerificationsOptions, staleTime: "static" }),
  component: AdminVerificationsPage,
});

interface QueueRow {
  id: string;
  account_id: string;
  document_type: string;
  file_url: string;
  status: string;
  created_at: string;
  rc_number: string | null;
  nif_number: string | null;
  nis_number: string | null;
  article_number: string | null;
  rejection_reason: string | null;
  accounts: { display_name: string; account_type: string; is_verified: boolean } | null;
}

function AdminVerificationsPage(): React.JSX.Element {
  const { userId } = useAuth();
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: rows = [], isLoading } = useQuery(adminVerificationsOptions);

  const pending = rows.filter((row) => row.status.toLowerCase() === "pending");

  async function review(row: QueueRow, approve: boolean): Promise<void> {
    if (userId === null) {return;}
    const reason = (reasons[row.id] ?? "").trim();
    if (!approve && reason.length === 0) {
      toast.error(t("adminRejectReasonRequired"));
      return;
    }
    setBusyId(row.id);
    try {
      const { error } = await supabase
        .from("account_verification_documents")
        .update({
          status: approve ? "approved" : "rejected",
          reviewed_by: userId,
          reviewed_at: new Date().toISOString(),
          rejection_reason: approve ? null : reason,
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      if (error !== null) {throw new Error(error.message);}
      const { error: accountError } = await supabase
        .from("accounts")
        .update({ is_verified: approve, updated_at: new Date().toISOString() })
        .eq("id", row.account_id);
      if (accountError !== null) {throw new Error(accountError.message);}
      const { data: members } = await supabase
        .from("account_members")
        .select("user_id")
        .eq("account_id", row.account_id);
      const title = approve
        ? t("notifVerificationApprovedTitle")
        : t("notifVerificationRejectedTitle");
      const body = approve
        ? t("notifVerificationApprovedBody")
        : t("notifVerificationRejectedBody", { reason });
      await Promise.all(
        (members ?? []).map((member) =>
          supabase.from("notifications").insert({
            user_id: member.user_id,
            type: "ACCOUNT",
            title,
            body,
          }),
        ),
      );
      toast.success(approve ? t("adminApproveSuccess") : t("adminRejectSuccess"));
      await queryClient.invalidateQueries({ queryKey: ["admin-verifications"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("invoiceError"));
    } finally {
      setBusyId(null);
    }
  }

  async function openDocument(path: string): Promise<void> {
    const url = await signedVerificationUrl(path);
    if (url === null) {
      toast.error(t("taxFileUnavailable"));
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{t("adminVerifications")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("adminVerificationsSubtitle")}</p>
        </div>

        {isLoading ? (
          <div className="h-40 rounded-3xl bg-muted animate-pulse" />
        ) : pending.length === 0 ? (
          <div className="bg-card border border-border rounded-3xl p-8 text-center text-sm text-muted-foreground shadow-card">
            {t("adminNoPendingVerifications")}
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map((row) => (
              <div
                key={row.id}
                className="bg-card border border-border rounded-3xl p-6 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{row.accounts?.display_name ?? row.account_id}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.accounts?.account_type ?? "—"} · {formatJoinDate(row.created_at, lang)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-secondary text-brand-pink text-xs font-semibold">
                    {t("taxStatusPending")}
                  </span>
                </div>

                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  <p>
                    <span className="text-muted-foreground">{t("taxRcLabel")}: </span>
                    {row.rc_number ?? "—"}
                  </p>
                  <p>
                    <span className="text-muted-foreground">{t("taxNifLabel")}: </span>
                    {row.nif_number ?? "—"}
                  </p>
                  <p>
                    <span className="text-muted-foreground">{t("taxNisLabel")}: </span>
                    {row.nis_number ?? "—"}
                  </p>
                  <p>
                    <span className="text-muted-foreground">{t("taxArticleLabel")}: </span>
                    {row.article_number ?? "—"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void openDocument(row.file_url)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-pink hover:underline"
                >
                  <ExternalLink size={14} /> {t("adminOpenDocument")}
                </button>

                <div className="space-y-2">
                  <textarea
                    value={reasons[row.id] ?? ""}
                    onChange={(event) =>{ 
                      setReasons((current) => ({ ...current, [row.id]: event.target.value })); }
                    }
                    placeholder={t("adminRejectReasonPlaceholder")}
                    rows={2}
                    className="w-full rounded-xl border border-input bg-background p-3 text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      className="inline-flex items-center gap-2 bg-status-success text-white"
                      disabled={busyId === row.id}
                      onClick={() => void review(row, true)}
                    >
                      {busyId === row.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={16} />
                      )}
                      {t("adminApprove")}
                    </Button>
                    <Button
                      variant="outline"
                      className="inline-flex items-center gap-2 text-status-error"
                      disabled={busyId === row.id}
                      onClick={() => void review(row, false)}
                    >
                      <XCircle size={16} /> {t("adminReject")}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
