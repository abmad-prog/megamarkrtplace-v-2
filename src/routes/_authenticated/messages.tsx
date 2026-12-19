import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { lazy, Suspense } from "react";
import type { InfiniteData } from "@tanstack/react-query";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import type { ChatConversationRow } from "@/hooks/use-chat-data";

const msgSearchSchema = z.object({
  conversationId: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/messages")({
  validateSearch: (input) => msgSearchSchema.parse(input),
  head: () => ({
    meta: [
      { title: "Messages — MEGA Marketplace" },
      { name: "description", content: "Real-time buyer and seller messaging on MEGA Marketplace." },
      { property: "og:title", content: "Messages — MEGA Marketplace" },
      { property: "og:description", content: "Chat in real time with buyers and sellers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      return;
    }
    const userId = data.user.id;
    const { data: rows } = await supabase
      .from("conversations")
      .select(
        "id, ad_id, updated_at, ads(id, user_id, title, images), conversation_participants(user_id, cleared_at)",
      )
      .order("updated_at", { ascending: false })
      .range(0, 49);
    const page: Array<ChatConversationRow> = rows ?? [];
    const infiniteData: InfiniteData<Array<ChatConversationRow>> = {
      pages: [page],
      pageParams: [0],
    };
    context.queryClient.setQueryData(["conversations", userId], infiniteData);
  },
  component: MessagesRoute,
});

const MessagesBody = lazy(async () => {
  const mod = await import("@/components/chat/MessagesBody");
  return { default: mod.MessagesBody };
});

function MessagesRoute(): React.JSX.Element {
  const { conversationId } = Route.useSearch();
  return (
    <DashboardShell wide>
      <Suspense
        fallback={
          <div
            className="h-[calc(100vh-8rem)] min-h-[540px] flex flex-col rounded-3xl border border-border bg-card overflow-hidden"
            aria-hidden="true"
          >
            <div className="flex-1 min-h-0 flex">
              <div className="w-80 max-w-[40%] border-e border-border p-4 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />
                ))}
              </div>
              <div className="flex-1 p-6 hidden sm:block">
                <div className="h-full rounded-2xl bg-muted animate-pulse" />
              </div>
            </div>
          </div>
        }
      >
        <MessagesBody conversationId={conversationId} embedded />
      </Suspense>
    </DashboardShell>
  );
}
