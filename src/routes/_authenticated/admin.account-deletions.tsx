import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, RotateCcw, Scale, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  buildRequestsCsv,
  daysRemaining,
  matchesRequestQuery,
  setLegalHold,
} from "@/lib/account-deletion";
import type { DeletionRequestRow } from "@/lib/account-deletion";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin/account-deletions")({
  head: () => ({
    meta: [
      { title: "Account deletion requests — MEGA Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminAccountDeletionsPage,
});

type RequestWithProfile = DeletionRequestRow & {
  profiles: { email: string; name: string; account_type: string | null } | null;
};

type Filter = "all" | "pending" | "due" | "completed" | "failed";

const FILTERS: ReadonlyArray<{ id: Filter; labelKey: TranslationKey }> = [
  { id: "all", labelKey: "adminDeletionFilterAll" },
  { id: "pending", labelKey: "adminDeletionFilterPending" },
  { id: "due", labelKey: "adminDeletionFilterDue" },
  { id: "completed", labelKey: "adminDeletionFilterCompleted" },
  { id: "failed", labelKey: "adminDeletionFilterFailed" },
];

function matchesFilter(row: RequestWithProfile, filter: Filter, now: number): boolean {
  switch (filter) {
    case "all":
      return true;
    case "pending":
      return row.status === "PENDING" || row.status === "PROCESSING";
    case "due":
      return row.status === "PENDING" && Date.parse(row.scheduled_deletion_at) <= now;
    case "completed":
      return row.status === "COMPLETED";
    case "failed":
      return row.status === "FAILED";
    default:
      return false;
  }
}

function AdminAccountDeletionsPage(): React.JSX.Element {
  const { t, lang, isRtl } = useI18n();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [retrying, setRetrying] = useState<string | null>(null);
  const [holdRow, setHoldRow] = useState<RequestWithProfile | null>(null);
  const [holdReason, setHoldReason] = useState("");
  const [savingHold, setSavingHold] = useState(false);
  const now = Date.now();

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["admin-account-deletions"],
    queryFn: async (): Promise<Array<RequestWithProfile>> => {
      const { data, error } = await supabase
        .from("account_deletion_requests")
        .select("*, profiles:user_id(email, name, account_type)")
        .order("requested_at", { ascending: false })
        .limit(200);
      if (error !== null) {throw new Error(error.message);}
      return (data ?? []);
    },
  });

  function formatDate(iso: string | null): string {
    if (iso === null) {return "—";}
    const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-DZ" : "en-GB";
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(iso));
  }

  async function refresh(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: ["admin-account-deletions"] });
  }

  async function retry(row: RequestWithProfile): Promise<void> {
    setRetrying(row.id);
    const { error } = await supabase.rpc("retry_account_deletion", { p_request_id: row.id });
    setRetrying(null);
    if (error !== null) {
      toast.error(`${t("adminDeletionRetryFailed")}: ${error.message}`);
      return;
    }
    toast.success(t("adminDeletionRetrySuccess"));
    await refresh();
  }

  async function saveHold(hold: boolean): Promise<void> {
    if (holdRow === null) {return;}
    if (hold && holdReason.trim() === "") {
      toast.error(t("adminDeletionLegalHoldReasonRequired"));
      return;
    }
    setSavingHold(true);
    try {
      await setLegalHold(holdRow.id, hold, hold ? holdReason.trim() : null);
      toast.success(t("adminDeletionLegalHoldSaved"));
      setHoldRow(null);
      setHoldReason("");
      await refresh();
    } catch (error) {
      const raw = error instanceof Error ? error.message : "";
      toast.error(raw === "" ? t("adminDeletionLegalHoldFailed") : raw);
    } finally {
      setSavingHold(false);
    }
  }

  function downloadCsv(): void {
    const csv = buildRequestsCsv(
      visible.map((row) => ({
        id: row.id,
        email: row.profiles?.email ?? "",
        name: row.profiles?.name ?? "",
        status: row.status,
        requested_at: row.requested_at,
        scheduled_deletion_at: row.scheduled_deletion_at,
        reason: row.reason,
        failure_reason: row.failure_reason,
        attempts: row.attempts,
        legal_hold: row.legal_hold,
      })),
    );
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `account-deletions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const visible = rows.filter(
    (row) =>
      matchesFilter(row, filter, now) &&
      matchesRequestQuery(
        {
          id: row.id,
          email: row.profiles?.email ?? "",
          name: row.profiles?.name ?? "",
        },
        query,
      ),
  );

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{t("adminAccountDeletionsTitle")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("adminAccountDeletionsSubtitle")}</p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setFilter(item.id);
                }}
                className={
                  filter === item.id
                    ? "px-4 h-9 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold"
                    : "px-4 h-9 rounded-full border border-border text-xs font-semibold hover:bg-muted"
                }
              >
                {t(item.labelKey)}
              </button>
            ))}
            <button
              type="button"
              onClick={downloadCsv}
              className="ms-auto inline-flex items-center gap-1.5 px-4 h-9 rounded-full border border-border text-xs font-semibold hover:bg-muted"
            >
              <Download size={14} />
              {t("adminDeletionExportCsv")}
            </button>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
            placeholder={t("adminDeletionSearch")}
            className="w-full sm:max-w-md px-4 h-11 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
          />
        </div>

        <div className="bg-card border border-border rounded-3xl overflow-x-auto shadow-card">
          <table className="w-full text-sm min-w-[1100px]" dir={isRtl ? "rtl" : "ltr"}>
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3 text-start">{t("adminDeletionUser")}</th>
                <th className="p-3 text-start">{t("adminDeletionType")}</th>
                <th className="p-3 text-start">{t("adminDeletionRequested")}</th>
                <th className="p-3 text-start">{t("adminDeletionScheduled")}</th>
                <th className="p-3 text-start">{t("adminDeletionRemaining")}</th>
                <th className="p-3 text-start">{t("adminDeletionStatus")}</th>
                <th className="p-3 text-start">{t("adminDeletionReason")}</th>
                <th className="p-3 text-start">{t("adminDeletionFailure")}</th>
                <th className="p-3 text-start">{t("adminDeletionAttempts")}</th>
                <th className="p-3 text-end">{t("adminDeletionAction")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="p-6 text-center text-muted-foreground">
                    {t("loading")}
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-6 text-center text-muted-foreground">
                    {t("adminDeletionNoResults")}
                  </td>
                </tr>
              ) : (
                visible.map((row) => {
                  const pending = row.status === "PENDING" && row.user_id !== null;
                  const left = pending ? daysRemaining(row.scheduled_deletion_at, now) : null;
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="p-3">
                        <p className="font-semibold">
                          {row.profiles?.name ?? row.user_id?.slice(0, 8) ?? "—"}
                        </p>
                        <p className="text-xs text-muted-foreground break-all">
                          {row.profiles?.email ?? "—"}
                        </p>
                        <p className="text-[10px] text-muted-foreground break-all">{row.id}</p>
                      </td>
                      <td className="p-3">{row.account_type ?? row.profiles?.account_type ?? "—"}</td>
                      <td className="p-3 whitespace-nowrap">{formatDate(row.requested_at)}</td>
                      <td className="p-3 whitespace-nowrap">
                        {formatDate(row.scheduled_deletion_at)}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {left === null ? "—" : t("adminDeletionDays", { days: left })}
                      </td>
                      <td className="p-3">
                        <span
                          className={
                            row.status === "FAILED"
                              ? "px-2.5 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-semibold whitespace-nowrap"
                              : "px-2.5 py-1 rounded-full bg-muted text-xs font-semibold whitespace-nowrap"
                          }
                        >
                          {row.status}
                        </span>
                        {row.legal_hold && (
                          <span className="ms-1 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/15 text-amber-700 text-[10px] font-semibold whitespace-nowrap">
                            <Scale size={11} />
                            {t("adminDeletionLegalHoldBadge")}
                          </span>
                        )}
                      </td>
                      <td className="p-3 max-w-[180px] text-xs text-muted-foreground">
                        {row.reason ?? "—"}
                        {row.legal_hold && row.legal_hold_reason !== null && (
                          <p className="mt-1 text-amber-700">{row.legal_hold_reason}</p>
                        )}
                      </td>
                      <td className="p-3 max-w-[180px] text-xs text-destructive break-words">
                        {row.failure_reason ?? "—"}
                      </td>
                      <td className="p-3 text-center">{row.attempts}</td>
                      <td className="p-3 text-end">
                        <div className="inline-flex flex-col items-end gap-1.5">
                          {row.status === "FAILED" && (
                            <button
                              type="button"
                              disabled={retrying === row.id}
                              onClick={() => void retry(row)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-muted disabled:opacity-60"
                            >
                              <RotateCcw size={13} />
                              {t("adminDeletionRetry")}
                            </button>
                          )}
                          {(row.status === "PENDING" || row.status === "FAILED") && (
                            <button
                              type="button"
                              onClick={() => {
                                setHoldRow(row);
                                setHoldReason(row.legal_hold_reason ?? "");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-muted"
                            >
                              {row.legal_hold ? <ShieldOff size={13} /> : <Scale size={13} />}
                              {row.legal_hold
                                ? t("adminDeletionLegalHoldRemove")
                                : t("adminDeletionLegalHoldAdd")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={holdRow !== null}
        onOpenChange={(value) => {
          if (!value) {
            setHoldRow(null);
            setHoldReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("adminDeletionLegalHoldTitle")}</DialogTitle>
            <DialogDescription>{t("adminDeletionLegalHoldBody")}</DialogDescription>
          </DialogHeader>
          {holdRow?.legal_hold === true ? (
            <p className="text-sm">
              {t("adminDeletionLegalHoldCurrent")}: {holdRow.legal_hold_reason ?? "—"}
            </p>
          ) : (
            <textarea
              value={holdReason}
              onChange={(e) => {
                setHoldReason(e.target.value);
              }}
              rows={3}
              maxLength={300}
              placeholder={t("adminDeletionLegalHoldReason")}
              className="w-full px-4 py-3 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink resize-none"
            />
          )}
          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                setHoldRow(null);
                setHoldReason("");
              }}
              className="px-4 h-10 rounded-xl border border-border text-sm font-semibold hover:bg-muted"
            >
              {t("deleteAccountCancel")}
            </button>
            {holdRow?.legal_hold === true ? (
              <button
                type="button"
                disabled={savingHold}
                onClick={() => void saveHold(false)}
                className="px-4 h-10 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
              >
                {savingHold ? t("updating") : t("adminDeletionLegalHoldRelease")}
              </button>
            ) : (
              <button
                type="button"
                disabled={savingHold}
                onClick={() => void saveHold(true)}
                className="px-4 h-10 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold disabled:opacity-60"
              >
                {savingHold ? t("updating") : t("adminDeletionLegalHoldSave")}
              </button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
