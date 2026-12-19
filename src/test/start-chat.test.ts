import { describe, expect, it, vi } from "vitest";
import { openOrStartChat } from "@/lib/start-chat";
import type { StartChatBackend, StartChatStepResult } from "@/lib/start-chat";

const ok = <T,>(data: T): StartChatStepResult<T> => ({ data, error: null });
const fail = (code: string, message: string): StartChatStepResult<never> => ({
  data: null,
  error: { code, message },
});

interface SendInput {
  conversationId: string;
  senderId: string;
  recipientId: string;
  content: string;
}

function createMocks() {
  const hasBlocked = vi.fn<StartChatBackend["hasBlocked"]>((blockerId, blockedId) =>
    Promise.resolve(ok(blockerId === "never" && blockedId === "never")),
  );
  const startConversation = vi.fn<StartChatBackend["startConversation"]>((sellerId, adId) =>
    Promise.resolve(ok(`${sellerId}:${adId ?? "none"}`)),
  );
  const sendMessage = vi.fn<StartChatBackend["sendMessage"]>((details: SendInput) =>
    Promise.resolve(details.content === "" ? fail("22023", "empty message") : ok(null)),
  );
  return {
    backend: { hasBlocked, startConversation, sendMessage } satisfies StartChatBackend,
    hasBlocked,
    startConversation,
    sendMessage,
  };
}

describe("start chat flow", () => {
  it("1. starts a first conversation with a seller", async () => {
    const { backend, startConversation, sendMessage } = createMocks();
    const result = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: null,
    });
    expect(result).toEqual({ conversationId: "seller-1:none" });
    expect(startConversation).toHaveBeenCalledWith("seller-1", null);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("2. reuses the conversation when messaging the same seller again", async () => {
    const { backend, startConversation } = createMocks();
    const first = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    const second = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(second).toEqual(first);
    expect(startConversation).toHaveBeenCalledTimes(2);
  });

  it("3. starts a conversation from a listing page and sends the first message", async () => {
    const { backend, startConversation, sendMessage } = createMocks();
    const result = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
      message: "  Is this still available?  ",
    });
    expect(result).toEqual({ conversationId: "seller-1:ad-1" });
    expect(startConversation).toHaveBeenCalledWith("seller-1", "ad-1");
    expect(sendMessage).toHaveBeenCalledWith({
      conversationId: "seller-1:ad-1",
      senderId: "buyer-1",
      recipientId: "seller-1",
      content: "Is this still available?",
    });
  });

  it("4. starts a conversation from a seller page using the seller's active listing", async () => {
    const { backend, startConversation, sendMessage } = createMocks();
    const result = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "seller-ad-1",
    });
    expect(result).toEqual({ conversationId: "seller-1:seller-ad-1" });
    expect(startConversation).toHaveBeenCalledWith("seller-1", "seller-ad-1");
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("5. returns blockedByYou when the user blocked the seller", async () => {
    const { backend, hasBlocked, startConversation } = createMocks();
    hasBlocked.mockImplementation((blockerId, blockedId) =>
      Promise.resolve(ok(blockerId === "buyer-1" && blockedId === "seller-1")),
    );
    const result = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(result).toEqual({ error: "blockedByYou" });
    expect(startConversation).not.toHaveBeenCalled();
  });

  it("6. returns blockedBySeller when the seller blocked the user", async () => {
    const { backend, hasBlocked, startConversation } = createMocks();
    hasBlocked.mockImplementation((blockerId, blockedId) =>
      Promise.resolve(ok(blockerId === "seller-1" && blockedId === "buyer-1")),
    );
    const result = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(result).toEqual({ error: "blockedBySeller" });
    expect(startConversation).not.toHaveBeenCalled();
  });

  it("7. prevents messaging yourself", async () => {
    const { backend, hasBlocked } = createMocks();
    const result = await openOrStartChat(backend, {
      userId: "user-1",
      sellerId: "user-1",
      adId: "ad-1",
    });
    expect(result).toEqual({ error: "selfConversation" });
    expect(hasBlocked).not.toHaveBeenCalled();
  });

  it("8. returns unauthenticated for a signed-out user", async () => {
    const { backend, hasBlocked } = createMocks();
    const result = await openOrStartChat(backend, {
      userId: null,
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(result).toEqual({ error: "unauthenticated" });
    expect(hasBlocked).not.toHaveBeenCalled();
  });

  it("9. maps conversation creation failures to safe errors", async () => {
    const { backend, startConversation } = createMocks();
    startConversation.mockImplementation(() =>
      Promise.resolve(fail("P0001", "An active listing and seller are required")),
    );
    const knownFailure = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(knownFailure).toEqual({ error: "messageNotSent" });

    startConversation.mockImplementation(() =>
      Promise.resolve(fail("XX000", "unexpected database error")),
    );
    const unknownFailure = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(unknownFailure).toEqual({ error: "unexpectedError" });
  });

  it("10. maps a failed first message to messageNotSent and an RLS block to blockedBySeller", async () => {
    const { backend, sendMessage } = createMocks();
    sendMessage.mockImplementation(() => Promise.resolve(fail("XX000", "insert failed")));
    const failed = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
      message: "Hello",
    });
    expect(failed).toEqual({ error: "messageNotSent" });

    sendMessage.mockImplementation(() =>
      Promise.resolve(fail("42501", "new row violates row-level security policy")),
    );
    const blocked = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
      message: "Hello",
    });
    expect(blocked).toEqual({ error: "blockedBySeller" });
  });

  it("11. opens an existing conversation", async () => {
    const { backend, startConversation } = createMocks();
    startConversation.mockImplementation(() => Promise.resolve(ok("conversation-existing")));
    const result = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(result).toEqual({ conversationId: "conversation-existing" });
  });

  it("12. never creates duplicate conversations for the same seller and listing", async () => {
    const { backend, startConversation } = createMocks();
    const conversations = new Map<string, string>();
    let created = 0;
    startConversation.mockImplementation((sellerId, adId) => {
      const key = `${sellerId}:${adId ?? "none"}`;
      const existing = conversations.get(key);
      if (existing !== undefined) {
        return Promise.resolve(ok(existing));
      }
      created += 1;
      const id = `conversation-${created}`;
      conversations.set(key, id);
      return Promise.resolve(ok(id));
    });
    const first = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    const second = await openOrStartChat(backend, {
      userId: "buyer-1",
      sellerId: "seller-1",
      adId: "ad-1",
    });
    expect(first).toEqual({ conversationId: "conversation-1" });
    expect(second).toEqual(first);
    expect(created).toBe(1);
  });
});
