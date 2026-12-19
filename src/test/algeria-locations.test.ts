import { describe, expect, it } from "vitest";
import {
  ALGERIA_WILAYAS,
  formatDzd,
  formatWhatsAppNumber,
  getCommunesForWilaya,
  isValidAlgerianPhone,
} from "@/lib/algeria-locations";

describe("Algerian localization rules", () => {
  it("includes all 69 Algerian wilayas with unique codes 01 through 69", () => {
    expect(ALGERIA_WILAYAS).toHaveLength(69);
    const codes = new Set(ALGERIA_WILAYAS.map((w) => w.code));
    expect(codes.size).toBe(69);
    expect(codes.has("01")).toBe(true);
    expect(codes.has("16")).toBe(true);
    expect(codes.has("69")).toBe(true);
  });

  it("returns communes for selected wilayas", () => {
    expect(getCommunesForWilaya("Algiers").length).toBeGreaterThan(0);
    expect(getCommunesForWilaya("Oran")).toContain("Oran");
    expect(getCommunesForWilaya("Unknown")).toEqual([]);
  });

  it("validates Algerian mobile and landline numbers and formats WhatsApp numbers", () => {
    expect(isValidAlgerianPhone("0550 12 34 56")).toBe(true);
    expect(isValidAlgerianPhone("+213661234567")).toBe(true);
    expect(isValidAlgerianPhone("0770998877")).toBe(true);
    expect(isValidAlgerianPhone("12345")).toBe(false);
    expect(formatWhatsAppNumber("0550 12 34 56")).toBe("213550123456");
    expect(formatWhatsAppNumber("+213661234567")).toBe("213661234567");
    expect(formatWhatsAppNumber("invalid")).toBeNull();
  });

  it("formats prices in DZD (DA / د.ج)", () => {
    expect(formatDzd(125_000, "en")).toContain("DA");
    expect(formatDzd(125_000, "ar")).toContain("د.ج");
  });
});
