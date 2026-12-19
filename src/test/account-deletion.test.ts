import { describe, expect, it } from "vitest";
import {
  daysRemaining,
  isRecoverable,
  normalizeDeletionReason,
  DELETION_REASON_MAX_LENGTH,
} from "@/lib/account-deletion";

const DAY = 86_400_000;
const NOW = Date.parse("2026-01-01T00:00:00.000Z");

describe("account deletion grace period", () => {
  it("counts the full 30 days right after the request", () => {
    expect(daysRemaining(new Date(NOW + 30 * DAY).toISOString(), NOW)).toBe(30);
  });

  it("rounds a partial day up", () => {
    expect(daysRemaining(new Date(NOW + 29.2 * DAY).toISOString(), NOW)).toBe(30);
    expect(daysRemaining(new Date(NOW + 0.5 * DAY).toISOString(), NOW)).toBe(1);
  });

  it("never returns a negative count", () => {
    expect(daysRemaining(new Date(NOW - 10 * DAY).toISOString(), NOW)).toBe(0);
  });

  it("handles a malformed date", () => {
    expect(daysRemaining("not-a-date", NOW)).toBe(0);
  });

  it("allows recovery before the deadline", () => {
    expect(isRecoverable("PENDING", new Date(NOW + DAY).toISOString(), NOW)).toBe(true);
  });

  it("blocks recovery after the deadline", () => {
    expect(isRecoverable("PENDING", new Date(NOW - 1).toISOString(), NOW)).toBe(false);
  });

  it("blocks recovery when the job is processing or completed", () => {
    const future = new Date(NOW + DAY).toISOString();
    expect(isRecoverable("PROCESSING", future, NOW)).toBe(false);
    expect(isRecoverable("COMPLETED", future, NOW)).toBe(false);
    expect(isRecoverable("CANCELLED", future, NOW)).toBe(false);
    expect(isRecoverable("FAILED", future, NOW)).toBe(false);
  });
});

describe("deletion reason", () => {
  it("returns null for an empty reason", () => {
    expect(normalizeDeletionReason("   ")).toBeNull();
  });

  it("trims the reason", () => {
    expect(normalizeDeletionReason("  No longer needed  ")).toBe("No longer needed");
  });

  it("rejects a reason above the limit", () => {
    const long = "a".repeat(DELETION_REASON_MAX_LENGTH + 1);
    expect(() => normalizeDeletionReason(long)).toThrow("REASON_TOO_LONG");
  });

  it("accepts a reason at the limit", () => {
    const limit = "a".repeat(DELETION_REASON_MAX_LENGTH);
    expect(normalizeDeletionReason(limit)).toHaveLength(DELETION_REASON_MAX_LENGTH);
  });
});
