import { describe, expect, it } from "vitest";
import { groupConversations } from "@/lib/conversations";

describe("One conversation box per account", () => {
  it("combines the same buyer and seller's listing threads while retaining every history ID", () => {
    const groups = groupConversations(
      [
        {
          id: "old-listing",
          updated_at: "2026-12-01",
          conversation_participants: [{ user_id: "buyer" }, { user_id: "seller" }],
        },
        {
          id: "new-listing",
          updated_at: "2026-12-06",
          conversation_participants: [{ user_id: "seller" }, { user_id: "buyer" }],
        },
      ],
      "buyer",
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]?.peerId).toBe("seller");
    expect(groups[0]?.conversationIds).toEqual(["old-listing", "new-listing"]);
    expect(groups[0]?.latestId).toBe("new-listing");
  });

  it("keeps different seller accounts separate", () => {
    const groups = groupConversations(
      [
        {
          id: "a",
          updated_at: "2026-12-01",
          conversation_participants: [{ user_id: "buyer" }, { user_id: "seller-a" }],
        },
        {
          id: "b",
          updated_at: "2026-12-06",
          conversation_participants: [{ user_id: "buyer" }, { user_id: "seller-b" }],
        },
      ],
      "buyer",
    );
    expect(groups.map((group) => group.peerId)).toEqual(["seller-b", "seller-a"]);
  });
});
