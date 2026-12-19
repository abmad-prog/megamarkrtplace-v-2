import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type StartChatError =
  | "unauthenticated"
  | "selfConversation"
  | "blockedByYou"
  | "blockedBySeller"
  | "messageNotSent"
  | "unexpectedError";

export type StartChatResult =
  | { conversationId: string }
  | { error: StartChatError };

/** Input needed to open or start a conversation with a seller. */
export interface StartChatInput {
  userId: string | null;
  sellerId: string;
  adId: string | null;
  message?: string;
}

/** Error shape returned by the chat backend calls. */
export interface StartChatErrorInfo {
  code: string;
  message: string;
}

/** Result of one backend call. */
export interface StartChatStepResult<T> {
  data: T | null;
  error: StartChatErrorInfo | null;
}

/** Backend operations used to open a conversation. */
export interface StartChatBackend {
  hasBlocked(blockerId: string, blockedId: string): Promise<StartChatStepResult<boolean>>;
  startConversation(sellerId: string, adId: string | null): Promise<StartChatStepResult<string>>;
  sendMessage(input: {
    conversationId: string;
    senderId: string;
    recipientId: string;
    content: string;
  }): Promise<StartChatStepResult<null>>;
}

function stepError(error: { code: string; message: string } | null): StartChatErrorInfo | null {
  return error === null ? null : { code: error.code, message: error.message };
}

const supabaseBackend: StartChatBackend = {
  async hasBlocked(blockerId, blockedId) {
    const { data, error } = await supabase.rpc("has_blocked", {
      _blocker: blockerId,
      _blocked: blockedId,
    });
    return { data: data ?? null, error: stepError(error) };
  },
  async startConversation(sellerId, adId) {
    const args: Database["public"]["Functions"]["start_or_get_conversation"]["Args"] = {
      _other_user_id: sellerId,
    };
    if (adId !== null) {
      args["_ad_id"] = adId;
    }
    const { data, error } = await supabase.rpc("start_or_get_conversation", args);
    return { data: data ?? null, error: stepError(error) };
  },
  async sendMessage(details) {
    const { error } = await supabase.from("messages").insert({
      conversation_id: details.conversationId,
      sender_id: details.senderId,
      recipient_id: details.recipientId,
      content: details.content,
    });
    return { data: null, error: stepError(error) };
  },
};

function mapRpcError(error: StartChatErrorInfo): StartChatError {
  if (error.code === "42501") {
    return "unauthenticated";
  }
  if (error.code === "P0001") {
    const message = error.message.toLowerCase();
    if (message.includes("yourself")) {
      return "selfConversation";
    }
    if (message.includes("not authenticated") || message.includes("inactive")) {
      return "unauthenticated";
    }
    return "messageNotSent";
  }
  return "unexpectedError";
}

/**
 * Open the existing conversation with a seller or start a new one, then send
 * an optional first message.
 * @param backend Backend operations for blocks, the RPC and messages.
 * @param input Current user, seller, optional ad and optional first message.
 * @returns The conversation id, or a safe error key.
 */
export async function openOrStartChat(
  backend: StartChatBackend,
  input: StartChatInput,
): Promise<StartChatResult> {
  const { userId, sellerId, adId } = input;
  if (userId === null || userId === "") {
    return { error: "unauthenticated" };
  }
  if (userId === sellerId) {
    return { error: "selfConversation" };
  }
  const ownBlock = await backend.hasBlocked(userId, sellerId);
  if (ownBlock.error !== null) {
    return { error: mapRpcError(ownBlock.error) };
  }
  if (ownBlock.data === true) {
    return { error: "blockedByYou" };
  }
  const sellerBlock = await backend.hasBlocked(sellerId, userId);
  if (sellerBlock.error !== null) {
    return { error: mapRpcError(sellerBlock.error) };
  }
  if (sellerBlock.data === true) {
    return { error: "blockedBySeller" };
  }
  const started = await backend.startConversation(sellerId, adId);
  if (started.error !== null) {
    return { error: mapRpcError(started.error) };
  }
  if (started.data === null || started.data === "") {
    return { error: "unexpectedError" };
  }
  const content = (input.message ?? "").trim();
  if (content !== "") {
    const sent = await backend.sendMessage({
      conversationId: started.data,
      senderId: userId,
      recipientId: sellerId,
      content,
    });
    if (sent.error !== null) {
      return { error: sent.error.code === "42501" ? "blockedBySeller" : "messageNotSent" };
    }
  }
  return { conversationId: started.data };
}

/**
 * Open or start a conversation with a seller using Supabase.
 * @param input Current user, seller, optional ad and optional first message.
 * @returns The conversation id, or a safe error key.
 */
export async function startChatWithSeller(input: StartChatInput): Promise<StartChatResult> {
  try {
    return await openOrStartChat(supabaseBackend, input);
  } catch {
    return { error: "unexpectedError" };
  }
}
