import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

export type DeletionRequestRow =
  Database["public"]["Tables"]["account_deletion_requests"]["Row"];
export type DeletionRequestStatus = DeletionRequestRow["status"];

export const DELETION_GRACE_DAYS = 30;
export const DELETION_REASON_MAX_LENGTH = 500;

export interface DeletionActionResult {
  requestId: string;
  scheduledDeletionAt: string | null;
  alreadyPending: boolean;
}

/**
 * Whole days left before permanent deletion, from server timestamps only.
 * @param scheduledDeletionAt Scheduled deletion timestamp.
 * @param nowMs Current time in milliseconds.
 * @returns Number of whole days left, or zero.
 */
export function daysRemaining(scheduledDeletionAt: string, nowMs: number = Date.now()): number {
  const deadline = Date.parse(scheduledDeletionAt);
  if (Number.isNaN(deadline)) {return 0;}
  return Math.max(0, Math.ceil((deadline - nowMs) / 86_400_000));
}

/**
 * Recovery is possible only while pending and before the deadline.
 * @param status Deletion request status.
 * @param scheduledDeletionAt Scheduled deletion timestamp.
 * @param nowMs Current time in milliseconds.
 * @returns True when the user can still cancel the deletion.
 */
export function isRecoverable(
  status: DeletionRequestStatus,
  scheduledDeletionAt: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (status !== "PENDING") {return false;}
  if (scheduledDeletionAt === null) {return false;}
  const deadline = Date.parse(scheduledDeletionAt);
  if (Number.isNaN(deadline)) {return false;}
  return deadline > nowMs;
}

export function normalizeDeletionReason(reason: string): string | null {
  const trimmed = reason.trim();
  if (trimmed.length === 0) {return null;}
  if (trimmed.length > DELETION_REASON_MAX_LENGTH) {
    throw new Error("REASON_TOO_LONG");
  }
  return trimmed;
}

const actionResultSchema = z.object({
  request_id: z.string().optional(),
  scheduled_deletion_at: z.string().nullable().optional(),
  already_pending: z.boolean().optional(),
});

function readActionResult(data: Json): DeletionActionResult {
  const parsed = actionResultSchema.safeParse(data ?? {});
  if (!parsed.success) {
    return { requestId: "", scheduledDeletionAt: null, alreadyPending: false };
  }
  const row = parsed.data;
  return {
    requestId: row.request_id ?? "",
    scheduledDeletionAt: row.scheduled_deletion_at ?? null,
    alreadyPending: row.already_pending === true,
  };
}

export async function requestAccountDeletion(reason: string): Promise<DeletionActionResult> {
  const { data, error } = await supabase.rpc("request_account_deletion", {
    p_reason: normalizeDeletionReason(reason),
  });
  if (error !== null) {throw new Error(error.message);}
  return readActionResult(data);
}

export async function cancelAccountDeletion(): Promise<void> {
  const { error } = await supabase.rpc("cancel_account_deletion");
  if (error !== null) {throw new Error(error.message);}
}

export async function fetchMyDeletionRequest(): Promise<DeletionRequestRow | null> {
  const { data: userData } = await supabase.auth.getUser();
  if (userData.user === null) {return null;}
  const { data, error } = await supabase
    .from("account_deletion_requests")
    .select("*")
    .eq("user_id", userData.user.id)
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error !== null) {throw new Error(error.message);}
  return data;
}

export async function setLegalHold(
  requestId: string,
  hold: boolean,
  reason: string | null,
): Promise<void> {
  const { error } = await supabase.rpc("set_account_deletion_legal_hold", {
    p_request_id: requestId,
    p_hold: hold,
    p_reason: reason,
  });
  if (error !== null) {throw new Error(error.message);}
}

/**
 * Downloads the signed-in user's data as a JSON file.
 * @returns Nothing; the browser downloads the file.
 */
export async function exportMyAccountData(): Promise<void> {
  const { data, error } = await supabase.rpc("export_my_account_data");
  if (error !== null) {throw new Error(error.message);}
  const blob = new Blob([JSON.stringify(data ?? {}, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `mega-account-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function cell(value: string | number | boolean | null): string {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

/**
 * Stable CSV for the admin table. Quotes every field and escapes quotes.
 * @param rows Deletion request rows to export.
 * @returns The CSV text.
 */
export function buildRequestsCsv(
  rows: ReadonlyArray<{
    id: string;
    email: string;
    name: string;
    status: string;
    requested_at: string;
    scheduled_deletion_at: string;
    reason: string | null;
    failure_reason: string | null;
    attempts: number;
    legal_hold: boolean;
  }>,
): string {
  const header = [
    "request_id",
    "email",
    "name",
    "status",
    "requested_at",
    "scheduled_deletion_at",
    "reason",
    "failure_reason",
    "attempts",
    "legal_hold",
  ];
  const lines = rows.map((row) =>
    [
      row.id,
      row.email,
      row.name,
      row.status,
      row.requested_at,
      row.scheduled_deletion_at,
      row.reason,
      row.failure_reason,
      row.attempts,
      row.legal_hold,
    ]
      .map((value) => cell(value))
      .join(","),
  );
  return [header.join(","), ...lines].join("\r\n");
}

/**
 * Case-insensitive match on email, name or request id.
 * @param row Searchable row fields.
 * @param query Search text.
 * @returns True when the row matches.
 */
export function matchesRequestQuery(
  row: { email: string; name: string; id: string },
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === "") {return true;}
  return (
    row.email.toLowerCase().includes(needle) ||
    row.name.toLowerCase().includes(needle) ||
    row.id.toLowerCase().includes(needle)
  );
}

export const DELETION_STATUS_LABELS: Record<DeletionRequestStatus, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};
