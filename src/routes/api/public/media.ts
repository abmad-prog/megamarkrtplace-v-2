import { createFileRoute } from "@tanstack/react-router";

const PUBLIC_MEDIA_PATH_REGEX =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(ads|avatars|covers)\/([a-zA-Z0-9._-]+)$/iu;

function resolveSupabaseUrl(): string | undefined {
  const fromEnv = import.meta.env["VITE_SUPABASE_URL"];
  const fromProcess = process.env["SUPABASE_URL"];
  const url = fromEnv ?? fromProcess;
  return url === undefined || url === "" ? undefined : url.replace(/\/+$/u, "");
}

export const Route = createFileRoute("/api/public/media")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const url = new URL(request.url);
        const rawPath = url.searchParams.get("path");
        if (
          rawPath === null ||
          rawPath.trim() === "" ||
          rawPath.includes("..") ||
          rawPath.startsWith("/")
        ) {
          return new Response("Invalid path", { status: 400 });
        }

        if (PUBLIC_MEDIA_PATH_REGEX.exec(rawPath) === null) {
          return new Response("Forbidden", { status: 403 });
        }

        const supabaseUrl = resolveSupabaseUrl();
        if (supabaseUrl === undefined) {
          return new Response("Storage is not configured", { status: 500 });
        }

        // The bucket is public, so the browser can read the file straight from storage.
        return new Response(null, {
          status: 302,
          headers: {
            Location: `${supabaseUrl}/storage/v1/object/public/marketplace-media/${rawPath}`,
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
