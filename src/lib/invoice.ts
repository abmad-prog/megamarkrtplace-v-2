/** Pure invoice math for proforma invoices (DZD, TVA and stamp duty). */
import { z } from "zod";
import type { TranslationKey } from "./i18n";


export type TvaRate = 19 | 9 | 0;

export const TVA_RATES: ReadonlyArray<TvaRate> = [19, 9, 0];

export const STAMP_DUTY_MIN = 5;
export const STAMP_DUTY_MAX = 2500;

export interface InvoiceLineInput {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceTotals {
  subtotalHt: number;
  tvaAmount: number;
  stampDuty: number;
  totalTtc: number;
}

/**
 * Keeps money at two decimals without floating point noise.
 * @param value Money amount.
 * @returns The rounded amount.
 */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) {return 0;}
  const cents = Number((value * 100).toFixed(6));
  return Math.round(cents) / 100;
}

export function lineTotal(line: InvoiceLineInput): number {
  return roundMoney(Math.max(0, line.quantity) * Math.max(0, line.unitPrice));
}

export function computeSubtotalHt(lines: ReadonlyArray<InvoiceLineInput>): number {
  return roundMoney(lines.reduce((sum, line) => sum + lineTotal(line), 0));
}

/**
 * Algerian stamp duty (droit de timbre): 1% of the total, between 5 and 2500 DZD.
 * @param totalTtc Total amount including tax.
 * @returns The suggested stamp duty.
 */
export function suggestStampDuty(totalTtc: number): number {
  if (totalTtc <= 0) {return 0;}
  const raw = roundMoney(totalTtc * 0.01);
  return Math.min(STAMP_DUTY_MAX, Math.max(STAMP_DUTY_MIN, raw));
}

export function computeInvoiceTotals(
  lines: ReadonlyArray<InvoiceLineInput>,
  tvaRate: TvaRate,
  stampDuty: number,
): InvoiceTotals {
  const subtotalHt = computeSubtotalHt(lines);
  const tvaAmount = roundMoney(subtotalHt * (tvaRate / 100));
  const safeStamp = Math.max(0, roundMoney(stampDuty));
  return {
    subtotalHt,
    tvaAmount,
    stampDuty: safeStamp,
    totalTtc: roundMoney(subtotalHt + tvaAmount + safeStamp),
  };
}

const invoiceDateSchema = z.union([z.string().transform((value) => new Date(value)), z.date()]);

export function formatInvoiceNumber(sequence: number, date: Date | string): string {
  const parsed = invoiceDateSchema.parse(date);
  const year = Number.isNaN(parsed.getTime()) ? new Date().getFullYear() : parsed.getFullYear();
  const safeSequence = Math.max(1, Math.round(sequence));
  return `PRO-${year}-${String(safeSequence).padStart(4, "0")}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const TVA_LABEL_KEY: Record<TvaRate, TranslationKey> = {
  19: "invoiceTvaGeneral",
  9: "invoiceTvaReduced",
  0: "invoiceTvaExempt",
};
