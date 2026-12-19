import { describe, expect, it } from "vitest";
import {
  computeInvoiceTotals,
  computeSubtotalHt,
  formatInvoiceNumber,
  lineTotal,
  suggestStampDuty,
} from "../lib/invoice";

describe("invoice math", () => {
  const cement = { description: "Ciment 50kg", quantity: 10, unitPrice: 850 };
  const transport = { description: "Transport", quantity: 1, unitPrice: 3000.5 };
  const lines = [cement, transport];

  it("computes line totals and subtotal HT", () => {
    expect(lineTotal(cement)).toBe(8500);
    expect(lineTotal(transport)).toBe(3000.5);
    expect(computeSubtotalHt(lines)).toBe(11_500.5);
  });

  it("applies the 19% TVA and the stamp duty", () => {
    const totals = computeInvoiceTotals(lines, 19, 120);
    expect(totals.subtotalHt).toBe(11_500.5);
    expect(totals.tvaAmount).toBe(2185.1);
    expect(totals.totalTtc).toBe(13_805.6);
  });

  it("applies the 9% TVA", () => {
    const totals = computeInvoiceTotals(lines, 9, 0);
    expect(totals.tvaAmount).toBe(1035.05);
    expect(totals.totalTtc).toBe(12_535.55);
  });

  it("keeps the total equal to HT when the company is exempt", () => {
    const totals = computeInvoiceTotals(lines, 0, 0);
    expect(totals.tvaAmount).toBe(0);
    expect(totals.totalTtc).toBe(totals.subtotalHt);
  });

  it("suggests a stamp duty between 5 and 2500 DZD", () => {
    expect(suggestStampDuty(0)).toBe(0);
    expect(suggestStampDuty(100)).toBe(5);
    expect(suggestStampDuty(10_000)).toBe(100);
    expect(suggestStampDuty(900_000)).toBe(2500);
  });

  it("formats the invoice number with the year and a 4 digit sequence", () => {
    expect(formatInvoiceNumber(7, "2026-12-13")).toBe("PRO-2026-0007");
    expect(formatInvoiceNumber(0, "2026-12-13")).toBe("PRO-2026-0001");
  });
});
