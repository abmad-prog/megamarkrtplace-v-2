import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const CHAT_PATH_REGEX =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/chat\/[a-zA-Z0-9._-]+$/iu;

const chatMediaInputSchema = z.object({
  mediaUrl: z.string().trim().min(1).max(500),
});

function extractChatStoragePath(mediaUrl: string): string | null {
  if (mediaUrl.startsWith("/api/public/media?path=")) {
    const raw = mediaUrl.slice("/api/public/media?path=".length);
    try {
      const decoded = decodeURIComponent(raw);
      return CHAT_PATH_REGEX.test(decoded) ? decoded : null;
    } catch {
      return null;
    }
  }
  return CHAT_PATH_REGEX.test(mediaUrl) ? mediaUrl : null;
}

export const getChatMediaSignedUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { mediaUrl: string }) => chatMediaInputSchema.parse(input))
  .handler(async ({ context, data }): Promise<{ url: string }> => {
    const storagePath = extractChatStoragePath(data.mediaUrl);
    if (storagePath === null) {
      throw new Error("Invalid chat media path");
    }

    const legacyUrl = `/api/public/media?path=${encodeURIComponent(storagePath)}`;
    const ownerId = storagePath.split("/")[0] ?? "";

    if (ownerId !== context.userId) {
      const { data: msgRows, error: msgError } = await context.supabase
        .from("messages")
        .select("id")
        .or(`media_url.eq.${storagePath},media_url.eq.${legacyUrl}`)
        .limit(1);

      if (msgError !== null || msgRows === null || msgRows.length === 0) {
        throw new Error("Forbidden: You do not have access to this attachment");
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error: signError } = await supabaseAdmin.storage
      .from("marketplace-media")
      .createSignedUrl(storagePath, 300);

    if (signError !== null || signed === null) {
      throw new Error("Could not load attachment");
    }

    return { url: signed.signedUrl };
  });
