import { describe, expect, it } from "vitest";
import { buildRequestsCsv, matchesRequestQuery } from "@/lib/account-deletion";

const row = {
  id: "11111111-2222-3333-4444-555555555555",
  email: "sara@example.dz",
  name: "Sara B",
  status: "PENDING",
  requested_at: "2026-12-01T10:00:00Z",
  scheduled_deletion_at: "2026-12-31T10:00:00Z",
  reason: "Moving away",
  failure_reason: null,
  attempts: 0,
  legal_hold: false,
};

describe("buildRequestsCsv", () => {
  it("writes a header and one line per request", () => {
    const csv = buildRequestsCsv([row]);
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("request_id");
    expect(lines[0]).toContain("legal_hold");
    expect(lines[1]).toContain("sara@example.dz");
  });

  it("escapes quotes and keeps commas inside one field", () => {
    const csv = buildRequestsCsv([{ ...row, reason: 'Says "stop", now' }]);
    expect(csv).toContain('"Says ""stop"", now"');
    expect(csv.split("\r\n")[1]?.startsWith('"11111111-2222-3333-4444-555555555555"')).toBe(true);
  });

  it("writes empty cells for missing values", () => {
    const csv = buildRequestsCsv([{ ...row, reason: null, failure_reason: null }]);
    expect(csv).toContain('"",""');
  });
});

describe("matchesRequestQuery", () => {
  it("matches email, name and id without case", () => {
    expect(matchesRequestQuery(row, "SARA@")).toBe(true);
    expect(matchesRequestQuery(row, "sara b")).toBe(true);
    expect(matchesRequestQuery(row, "3333")).toBe(true);
  });

  it("returns every row for an empty query", () => {
    expect(matchesRequestQuery(row, "   ")).toBe(true);
  });

  it("rejects a different user", () => {
    expect(matchesRequestQuery(row, "karim")).toBe(false);
  });
});
