import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type VerificationDocumentRow =
  Database["public"]["Tables"]["account_verification_documents"]["Row"];

export interface TaxProfile {
  accountId: string;
  businessName: string;
  legalForm: string;
  businessSector: string;
  rcNumber: string;
  nifNumber: string;
  nisNumber: string;
  articleNumber: string;
  address: string;
  website: string;
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function emptyTaxProfile(accountId: string, displayName = ""): TaxProfile {
  return {
    accountId,
    businessName: displayName,
    legalForm: "",
    businessSector: "",
    rcNumber: "",
    nifNumber: "",
    nisNumber: "",
    articleNumber: "",
    address: "",
    website: "",
  };
}

export async function fetchTaxProfile(accountId: string): Promise<TaxProfile | null> {
  const { data, error } = await supabase
    .from("companies")
    .select("*")
    .eq("account_id", accountId)
    .maybeSingle();
  if (error !== null) {throw new Error(error.message);}
  if (data === null) {return null;}
  return {
    accountId: data.account_id,
    businessName: data.company_name,
    legalForm: data.legal_form ?? "",
    businessSector: data.business_sector ?? "",
    rcNumber: data.rc_number ?? "",
    nifNumber: data.nif_number ?? "",
    nisNumber: data.nis_number ?? "",
    articleNumber: data.article_number ?? "",
    address: data.address ?? "",
    website: data.website ?? "",
  };
}

export async function saveTaxProfile(profile: TaxProfile): Promise<void> {
  const payload = {
    account_id: profile.accountId,
    company_name: profile.businessName.trim().length > 0 ? profile.businessName.trim() : "Business",
    legal_form: emptyToNull(profile.legalForm),
    business_sector: emptyToNull(profile.businessSector),
    rc_number: emptyToNull(profile.rcNumber),
    nif_number: emptyToNull(profile.nifNumber),
    nis_number: emptyToNull(profile.nisNumber),
    article_number: emptyToNull(profile.articleNumber),
    address: emptyToNull(profile.address),
    website: emptyToNull(profile.website),
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("companies").upsert(payload, { onConflict: "account_id" });
  if (error !== null) {throw new Error(error.message);}
}

const VERIFICATION_BUCKET = "verification-docs";

/**
 * Uploads a commercial register file to the private bucket.
 * @param userId Signed-in user id.
 * @param file File to upload.
 * @returns The storage path.
 */
export async function uploadVerificationFile(userId: string, file: File): Promise<string> {
  const ext = (file.name.split(".").pop() ?? "pdf").replaceAll(/[^a-zA-Z0-9]/gu, "").slice(0, 8) || "pdf";
  const path = `${userId}/verification/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(VERIFICATION_BUCKET).upload(path, file, {
    contentType: file.type || "application/pdf",
    upsert: false,
  });
  if (error !== null) {throw new Error(error.message);}
  return path;
}

/**
 * Short-lived signed link for a private verification file.
 * @param path Verification file path.
 * @returns The signed link, or null on failure.
 */
export async function signedVerificationUrl(path: string): Promise<string | null> {
  if (path.startsWith("http")) {return path;}
  const { data, error } = await supabase.storage
    .from(VERIFICATION_BUCKET)
    .createSignedUrl(path, 60 * 10);
  if (error !== null) {return null;}
  return data.signedUrl;
}

export async function fetchVerificationHistory(
  accountId: string,
): Promise<Array<VerificationDocumentRow>> {
  const { data, error } = await supabase
    .from("account_verification_documents")
    .select("*")
    .eq("account_id", accountId)
    .order("created_at", { ascending: false });
  if (error !== null) {throw new Error(error.message);}
  return data ?? [];
}

export interface VerificationSubmission {
  rcNumber: string;
  nifNumber: string;
  nisNumber: string;
  articleNumber: string;
  filePath: string;
}

export async function submitTaxVerification(
  accountId: string,
  submission: VerificationSubmission,
): Promise<void> {
  const { error } = await supabase.from("account_verification_documents").insert({
    account_id: accountId,
    document_type: "commercial_register",
    file_url: submission.filePath,
    status: "pending",
    rc_number: emptyToNull(submission.rcNumber),
    nif_number: emptyToNull(submission.nifNumber),
    nis_number: emptyToNull(submission.nisNumber),
    article_number: emptyToNull(submission.articleNumber),
  });
  if (error !== null) {throw new Error(error.message);}
}

export function isPending(status: string): boolean {
  return status.toLowerCase() === "pending";
}

export function isApproved(status: string): boolean {
  return ["approved", "verified"].includes(status.toLowerCase());
}

export function isRejected(status: string): boolean {
  const value = status.toLowerCase();
  return value === "rejected" || value === "reject";
}

/**
 * Validates the fiscal identifiers. NIF must be 15 to 20 digits.
 * @param values Fiscal identifiers to check.
 * @returns The invalid field name, or null when all are valid.
 */
export function validateFiscalIds(values: {
  rcNumber: string;
  nifNumber: string;
  nisNumber: string;
}): "rc" | "nif" | "nis" | null {
  if (values.rcNumber.trim().length === 0) {return "rc";}
  const nif = values.nifNumber.replaceAll(/\s/gu, "");
  if (!/^\d{15,20}$/u.test(nif)) {return "nif";}
  if (values.nisNumber.trim().length === 0) {return "nis";}
  return null;
}
