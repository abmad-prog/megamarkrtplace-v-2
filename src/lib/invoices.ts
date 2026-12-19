import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { computeInvoiceTotals, formatInvoiceNumber, lineTotal } from './invoice';
import type { InvoiceLineInput, TvaRate } from './invoice';

export type InvoiceRow = Database["public"]["Tables"]["invoices"]["Row"];
export type InvoiceItemRow = Database["public"]["Tables"]["invoice_items"]["Row"];

export interface InvoiceWithItems {
  invoice: InvoiceRow;
  items: Array<InvoiceItemRow>;
}

const SELECT_INVOICE_WITH_ITEMS = "*, invoice_items(*)";

export async function fetchInvoices(accountId: string): Promise<Array<InvoiceRow>> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("account_id", accountId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error !== null) {throw new Error(error.message);}
  return data ?? [];
}

export async function fetchInvoice(invoiceId: string): Promise<InvoiceWithItems | null> {
  const { data, error } = await supabase
    .from("invoices")
    .select(SELECT_INVOICE_WITH_ITEMS)
    .eq("id", invoiceId)
    .maybeSingle();
  if (error !== null) {throw new Error(error.message);}
  if (data === null) {return null;}
  const items: Array<InvoiceItemRow> = data.invoice_items ?? [];
  return {
    invoice: data,
    items: items.toSorted((a, b) => a.position - b.position),
  };
}

/**
 * Next sequence for the current year, used to build the invoice number.
 * @param accountId Account id.
 * @returns The next sequence number.
 */
export async function nextInvoiceSequence(accountId: string): Promise<number> {
  const year = new Date().getFullYear();
  const { count, error } = await supabase
    .from("invoices")
    .select("id", { count: "exact", head: true })
    .eq("account_id", accountId)
    .gte("issue_date", `${year}-01-01`);
  if (error !== null) {throw new Error(error.message);}
  return (count ?? 0) + 1;
}

export interface NewInvoiceInput {
  accountId: string;
  userId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  issueDate: string;
  tvaRate: TvaRate;
  stampDuty: number;
  notes: string;
  lines: ReadonlyArray<InvoiceLineInput>;
}

export async function createInvoice(input: NewInvoiceInput): Promise<string> {
  const sequence = await nextInvoiceSequence(input.accountId);
  const totals = computeInvoiceTotals(input.lines, input.tvaRate, input.stampDuty);
  const { data, error } = await supabase
    .from("invoices")
    .insert({
      account_id: input.accountId,
      created_by: input.userId,
      invoice_number: formatInvoiceNumber(sequence, input.issueDate),
      client_name: input.clientName.trim(),
      client_phone: input.clientPhone.trim().length > 0 ? input.clientPhone.trim() : null,
      client_email: input.clientEmail.trim().length > 0 ? input.clientEmail.trim() : null,
      client_address: input.clientAddress.trim().length > 0 ? input.clientAddress.trim() : null,
      issue_date: input.issueDate,
      tva_rate: input.tvaRate,
      stamp_duty: totals.stampDuty,
      subtotal_ht: totals.subtotalHt,
      tva_amount: totals.tvaAmount,
      total_ttc: totals.totalTtc,
      notes: input.notes.trim().length > 0 ? input.notes.trim() : null,
      status: "draft",
    })
    .select("id")
    .single();
  if (error !== null) {throw new Error(error.message);}

  const invoiceId = data.id;
  const items = input.lines.map((line, index) => ({
    invoice_id: invoiceId,
    description: line.description.trim(),
    quantity: line.quantity,
    unit_price: line.unitPrice,
    line_total: lineTotal(line),
    position: index,
  }));
  const { error: itemsError } = await supabase.from("invoice_items").insert(items);
  if (itemsError !== null) {throw new Error(itemsError.message);}
  return invoiceId;
}

export async function setInvoiceStatus(invoiceId: string, status: string): Promise<void> {
  const { error } = await supabase
    .from("invoices")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", invoiceId);
  if (error !== null) {throw new Error(error.message);}
}

export async function deleteInvoice(invoiceId: string): Promise<void> {
  const { error } = await supabase.from("invoices").delete().eq("id", invoiceId);
  if (error !== null) {throw new Error(error.message);}
}
