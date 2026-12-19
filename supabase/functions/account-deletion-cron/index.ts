// MEGA Marketplace — scheduled permanent deletion.
// Runs on Supabase Edge Functions (Deno), called by pg_cron or the Supabase
// scheduler every day. Uses the service role because permanent deletion is
// privileged. Never expose this function without the CRON_SECRET header.
//
// 1) supabase secrets set CRON_SECRET=<long random string>
// 2) supabase functions deploy account-deletion-cron --no-verify-jwt
// 3) Schedule (pg_cron + pg_net), once:
//    SELECT cron.schedule(
//      'mega-account-deletion-cron',
//      '15 2 * * *',
//      $$
//      SELECT net.http_post(
//        url := 'https://<project-ref>.supabase.co/functions/v1/account-deletion-cron',
//        headers := jsonb_build_object(
//          'Content-Type', 'application/json',
//          'x-cron-secret', '<the same CRON_SECRET>'
//        ),
//        body := '{}'::jsonb
//      );
//      $$
//    );
//
// The SQL function is idempotent: it locks due rows, revalidates the status,
// and skips rows that another run already processed.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@4.6.7";
import type { Database, Json } from "../../../src/integrations/supabase/types.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const resultSchema = z.object({
  files: z.array(z.string()).optional(),
  processed: z.number().int().optional(),
  failed: z.number().int().optional(),
});

interface StorageTarget {
  bucket: string;
  path: string;
}

function json(body: Json, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

/**
 * Turns a public storage URL or a relative verification path into a bucket path.
 * @param file Public URL or relative verification path.
 * @returns The bucket name and the path inside it.
 */
function toStorageTarget(file: string): StorageTarget {
  const publicMarker = "/storage/v1/object/public/";
  const signedMarker = "/storage/v1/object/";
  if (file.startsWith("http")) {
    for (const marker of [publicMarker, signedMarker]) {
      const index = file.indexOf(marker);
      if (index !== -1) {
        const rest = file.slice(index + marker.length).split("?")[0] ?? "";
        const slash = rest.indexOf("/");
        if (slash !== -1) {
          return { bucket: rest.slice(0, slash), path: decodeURIComponent(rest.slice(slash + 1)) };
        }
      }
    }
    return { bucket: "marketplace-media", path: file };
  }
  if (file.startsWith("marketplace-media/")) {
    return { bucket: "marketplace-media", path: file.slice("marketplace-media/".length) };
  }
  return { bucket: "verification-docs", path: file };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {return new Response("ok", { headers: cors });}
  if (req.method !== "POST") {return json({ error: "METHOD_NOT_ALLOWED" }, 405);}

  const secret = Deno.env.get("CRON_SECRET");
  if (secret === undefined || secret.length < 16) {
    return json({ error: "CRON_SECRET_NOT_CONFIGURED" }, 500);
  }
  if (req.headers.get("x-cron-secret") !== secret) {
    return json({ error: "UNAUTHORIZED" }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (url === undefined || serviceKey === undefined) {
    return json({ error: "SERVER_MISCONFIGURED" }, 500);
  }

  const admin = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.rpc("process_pending_deletions", { p_limit: 200 });
  if (error !== null) {return json({ error: error.message }, 500);}

  const parsedResult = resultSchema.safeParse(data ?? {});
  const result = parsedResult.success
    ? parsedResult.data
    : { files: undefined, processed: undefined, failed: undefined };
  const byBucket = new Map<string, Array<string>>();
  for (const file of result.files ?? []) {
    if (file.length === 0) {continue;}
    const target = toStorageTarget(file);
    const list = byBucket.get(target.bucket) ?? [];
    list.push(target.path);
    byBucket.set(target.bucket, list);
  }

  const removals: Array<Promise<{ bucket: string; count: number; message: string | null }>> = [];
  for (const [bucket, paths] of byBucket) {
    for (let i = 0; i < paths.length; i += 100) {
      const chunk = paths.slice(i, i + 100);
      removals.push(
        admin.storage
          .from(bucket)
          .remove(chunk)
          .then(({ error: removeError }) => ({
            bucket,
            count: chunk.length,
            message: removeError === null ? null : removeError.message,
          })),
      );
    }
  }

  const removalResults = await Promise.all(removals);
  let removed = 0;
  const errors: Array<string> = [];
  for (const outcome of removalResults) {
    if (outcome.message === null) {
      removed += outcome.count;
    } else {
      errors.push(`${outcome.bucket}: ${outcome.message}`);
    }
  }

  return json({
    ok: true,
    processed: result.processed ?? 0,
    failed: result.failed ?? 0,
    files_removed: removed,
    storage_errors: errors,
  });
});
